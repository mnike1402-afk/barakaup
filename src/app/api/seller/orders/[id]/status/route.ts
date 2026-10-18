import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { assertValidTransition } from '@/lib/order-state';
import { restoreStockTransaction } from '@/lib/inventory';

const statusUpdateSchema = z.object({
  status: z.enum(['CONFIRMED', 'READY_FOR_PICKUP', 'CANCELLED']),
  reason: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { businessId, user } = await requireSellerWithProfile();
    const { id } = await params;
    const body = await request.json();
    const data = statusUpdateSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { orderItems: true },
      });

      if (!order) {
        throw new Error('ORDER_NOT_FOUND: Order does not exist');
      }

      if (order.businessId !== businessId && user.role !== 'ADMIN') {
        throw new Error('FORBIDDEN: You do not own this order');
      }

      // State machine validation
      assertValidTransition(order.status, data.status);

      // If merchant cancels the order, restore inventory atomically
      if (data.status === 'CANCELLED') {
        await restoreStockTransaction(tx, order.id);
      }

      const res = await tx.order.update({
        where: { id },
        data: {
          status: data.status,
          cancellationReason:
            data.status === 'CANCELLED' ? data.reason || 'Cancelled by merchant' : undefined,
          cancelledAt: data.status === 'CANCELLED' ? new Date() : undefined,
        },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: `ORDER_STATUS_${data.status}`,
          entityType: 'Order',
          entityId: order.id,
          details: JSON.stringify({
            orderNumber: order.orderNumber,
            previousStatus: order.status,
            newStatus: data.status,
            reason: data.reason,
          }),
        },
      });

      return res;
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Failed to update order status';
    const status = message.startsWith('FORBIDDEN') ? 403 : message.startsWith('ORDER_NOT_FOUND') ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
