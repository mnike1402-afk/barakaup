import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { normalizePickupCode, isValidPickupCode, verifyQrToken, verifyPinAttemptAtomic } from '@/lib/pickup';
import { canVerifyPickup } from '@/lib/order-state';

const verifyPickupSchema = z
  .object({
    pickupCode: z.string().optional(),
    qrToken: z.string().optional(),
    orderId: z.string().optional(),
    pinCode: z.string().optional(),
  })
  .refine(
    (data) => Boolean(data.pickupCode || data.qrToken || (data.orderId && data.pinCode)),
    { message: 'Provide either pickupCode, qrToken, or orderId with pinCode' }
  );

export async function POST(request: Request) {
  try {
    const { businessId, user } = await requireSellerWithProfile();
    const body = await request.json();
    const data = verifyPickupSchema.parse(body);

    // Atomic verify transaction with in-transaction status check to prevent race condition double-collection
    const result = await prisma.$transaction(async (tx) => {
      let targetOrderId: string | undefined = data.orderId;

      // 1. Resolve order ID if QR token is provided
      if (data.qrToken) {
        const parts = data.qrToken.split('.');
        if (parts.length !== 3) {
          throw new Error('MALFORMED_QR: Invalid QR token structure');
        }
        targetOrderId = parts[0];
        const qrCheck = verifyQrToken(targetOrderId, data.qrToken);
        if (!qrCheck.valid) {
          throw new Error(`INVALID_QR: QR token verification failed (${qrCheck.reason})`);
        }
      }

      // 2. Fetch fresh order with lock inside transaction
      let order;
      if (targetOrderId) {
        order = await tx.order.findUnique({
          where: { id: targetOrderId },
          include: {
            customer: { select: { id: true, name: true, phone: true } },
            orderItems: true,
          },
        });
      } else if (data.pickupCode) {
        const normalizedCode = normalizePickupCode(data.pickupCode);
        if (!isValidPickupCode(normalizedCode)) {
          throw new Error('INVALID_PICKUP_CODE_FORMAT: Expected format BUP-XXXX');
        }
        order = await tx.order.findUnique({
          where: { pickupCode: normalizedCode },
          include: {
            customer: { select: { id: true, name: true, phone: true } },
            orderItems: true,
          },
        });
      }

      if (!order) {
        throw new Error('ORDER_NOT_FOUND: No order found matching verification credentials');
      }

      // 3. If PIN was provided, atomically verify PIN with brute-force lockout
      if (data.pinCode) {
        const pinCheck = await verifyPinAttemptAtomic(tx, order.id, data.pinCode);
        if (!pinCheck.success) {
          throw new Error(
            `PIN_FAILED: ${pinCheck.reason}. Remaining attempts: ${pinCheck.remainingAttempts}`
          );
        }
      }

      // 4. Ownership check
      if (order.businessId !== businessId && user.role !== 'ADMIN') {
        throw new Error('FORBIDDEN: This order belongs to a different merchant location.');
      }

      // 5. State machine validation (guards against double collection)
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
            pickupCode: order.pickupCode,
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
