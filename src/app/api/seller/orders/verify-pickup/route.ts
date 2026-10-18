import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { normalizePickupCode, isValidPickupCode } from '@/lib/pickup';
import { canVerifyPickup } from '@/lib/order-state';

const verifyPickupSchema = z.object({
  pickupCode: z.string().min(4, 'Pickup code is required'),
});

export async function POST(request: Request) {
  try {
    const { businessId, user } = await requireSellerWithProfile();
    const body = await request.json();
    const data = verifyPickupSchema.parse(body);

    const normalizedCode = normalizePickupCode(data.pickupCode);

    if (!isValidPickupCode(normalizedCode)) {
      return NextResponse.json(
        { error: 'Invalid pickup code format. Expected format: BUP-XXXX' },
        { status: 400 }
      );
    }

    // Atomic verify transaction with in-transaction status check to prevent race condition double-collection
    const result = await prisma.$transaction(async (tx) => {
      // 1. Fresh read inside transaction
      const order = await tx.order.findUnique({
        where: { pickupCode: normalizedCode },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
          orderItems: true,
        },
      });

      if (!order) {
        throw new Error(`ORDER_NOT_FOUND: No order found with pickup code: ${normalizedCode}`);
      }

      // 2. Ownership check
      if (order.businessId !== businessId && user.role !== 'ADMIN') {
        throw new Error('FORBIDDEN: This order belongs to a different merchant location.');
      }

      // 3. State machine validation (guards against double collection)
      const check = canVerifyPickup(order.status);
      if (!check.canVerify) {
        throw new Error(check.reason || 'Order cannot be collected');
      }

      // 4. Mark as COLLECTED
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'COLLECTED',
          collectedAt: new Date(),
        },
      });

      // 5. Audit log
      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'PICKUP_VERIFIED',
          entityType: 'Order',
          entityId: order.id,
          details: JSON.stringify({
            orderNumber: order.orderNumber,
            pickupCode: normalizedCode,
            customerName: order.customer.name,
            totalDiscounted: order.totalDiscounted,
          }),
        },
      });

      return { order, updated };
    });

    return NextResponse.json({
      success: true,
      message: `Pickup verified! Order #${result.order.orderNumber} successfully collected.`,
      order: {
        id: result.updated.id,
        orderNumber: result.order.orderNumber,
        status: result.updated.status,
        collectedAt: result.updated.collectedAt,
        customerName: result.order.customer.name,
        customerPhone: result.order.customer.phone,
        totalDiscounted: result.order.totalDiscounted,
        itemsCount: result.order.orderItems.length,
      },
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Verification failed';
    const status = message.startsWith('FORBIDDEN') ? 403 : message.startsWith('ORDER_NOT_FOUND') ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
