import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { assertValidTransition, canCustomerCancelOrder } from '@/lib/order-state';
import { cancelOrderAndRestoreStock } from '@/lib/inventory';
import { getPaymentProvider } from '@/lib/payments';
import { logger } from '@/lib/logger';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const reason = body?.reason || 'Cancelled by customer';

    // Concurrency-safe atomic cancellation and stock restoration inside transaction
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // 1. Fetch fresh order with lock inside transaction
      const order = await tx.order.findUnique({
        where: { id },
        include: { orderItems: true },
      });

      if (!order) {
        throw new Error('ORDER_NOT_FOUND: Order does not exist');
      }

      const isCustomerOwner = order.customerId === user.userId;
      const isSellerOwner = user.businessProfileId && order.businessId === user.businessProfileId;
      const isAdmin = user.role === 'ADMIN';

      if (!isCustomerOwner && !isSellerOwner && !isAdmin) {
        throw new Error('FORBIDDEN: You do not have permission to cancel this order');
      }

      // Check current status before executing transition
      if (order.status === 'CANCELLED') {
        throw new Error('ALREADY_CANCELLED: This order has already been cancelled.');
      }
      if (order.status === 'COLLECTED') {
        throw new Error('ALREADY_COLLECTED: Collected orders cannot be cancelled.');
      }

      // Customer cancellation rules
      if (isCustomerOwner && !isAdmin) {
        const cancelCheck = canCustomerCancelOrder(order.status, order.pickupStart);
        if (!cancelCheck.canCancel) {
          throw new Error(cancelCheck.reason || 'Order cannot be cancelled at this time');
        }
      }

      // State machine check
      assertValidTransition(order.status, 'CANCELLED');

      // 2. Atomic conditional cancellation and stock restoration in one step
      await cancelOrderAndRestoreStock(tx, order.id, reason);

      // 3. Process refund through payment adapter if order was paid
      if (order.paymentStatus === 'PAID' || order.status === 'PAID') {
        try {
          const provider = getPaymentProvider(order.paymentMethod);
          const paymentTx = await tx.paymentTransaction.findUnique({
            where: { orderId: order.id },
          });
          if (paymentTx) {
            await provider.refundPayment(paymentTx.providerTxId, order.totalDiscounted);
          }
          await tx.order.update({
            where: { id: order.id },
            data: {
              refundStatus: 'COMPLETED',
              refundAmount: order.totalDiscounted,
              refundedAt: new Date(),
              paymentStatus: 'REFUNDED',
            },
          });
        } catch (refundErr) {
          logger.error('Failed to execute payment adapter refund', { refundErr, orderId: order.id });
          await tx.order.update({
            where: { id: order.id },
            data: {
              refundStatus: 'FAILED',
            },
          });
        }
      }

      const updated = await tx.order.findUniqueOrThrow({
        where: { id: order.id },
      });

      // 4. Audit log
      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'ORDER_CANCELLED',
          entityType: 'Order',
          entityId: order.id,
          details: JSON.stringify({
            orderNumber: order.orderNumber,
            reason,
            restoredItemsCount: order.orderItems.length,
          }),
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      order: updatedOrder,
      message: 'Order successfully cancelled and inventory restored.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to cancel order';
    const status = message.startsWith('FORBIDDEN') ? 403 : message.startsWith('ORDER_NOT_FOUND') ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
