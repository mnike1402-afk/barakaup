import { prisma } from './prisma';
import { logger } from './logger';

export interface CronRunSummary {
  expiredHoldsReleased: number;
  listingsAutoClosed: number;
  noShowOrdersMarked: number;
}

/**
 * 1. 10-Minute Checkout Reservation Hold Release
 * Idempotently releases expired holds on unpaid orders, returning stock back to the listing.
 */
export async function releaseExpiredCheckoutHolds(): Promise<number> {
  const now = new Date();

  // Find candidate expired orders
  const expiredOrders = await prisma.order.findMany({
    where: {
      status: { in: ['CREATED', 'PENDING'] },
      heldUntil: { lt: now },
    },
    include: {
      orderItems: true,
    },
  });

  if (expiredOrders.length === 0) {
    return 0;
  }

  let releasedCount = 0;

  for (const order of expiredOrders) {
    try {
      await prisma.$transaction(async (tx) => {
        // Atomic conditional update to EXPIRED
        const updated = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE "Order"
          SET 
            status = 'EXPIRED',
            "cancellationReason" = 'Reservation expired (10-minute hold exceeded)',
            "updatedAt" = CURRENT_TIMESTAMP
          WHERE id = ${order.id} AND status IN ('CREATED', 'PENDING')
          RETURNING id;
        `;

        if (!updated || updated.length === 0) {
          // Another concurrent worker already processed this order
          return;
        }

        // Return reserved inventory back to active listings
        for (const item of order.orderItems) {
          await tx.$executeRaw`
            UPDATE "Listing"
            SET 
              quantity = quantity + ${item.quantity},
              status = CASE 
                WHEN status = 'SOLD_OUT' AND "pickupEnd" > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') AND status NOT IN ('SUSPENDED', 'INACTIVE', 'EXPIRED') THEN 'ACTIVE'
                ELSE status 
              END,
              "updatedAt" = CURRENT_TIMESTAMP
            WHERE id = ${item.listingId};
          `;
        }

        // Audit log
        await tx.auditLog.create({
          data: {
            action: 'HOLD_EXPIRED_RELEASED',
            entityType: 'Order',
            entityId: order.id,
            details: JSON.stringify({
              orderNumber: order.orderNumber,
              heldUntil: order.heldUntil,
              restoredItems: order.orderItems.length,
            }),
          },
        });

        releasedCount++;
      });
    } catch (err) {
      logger.error('Error releasing checkout hold for order', { orderId: order.id, err });
    }
  }

  return releasedCount;
}

/**
 * 2. Auto-close listings whose pickup window has expired
 */
export async function autoCloseExpiredListings(): Promise<number> {
  const result = await prisma.$executeRaw`
    UPDATE "Listing"
    SET 
      status = 'EXPIRED',
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE status = 'ACTIVE' AND "pickupEnd" < CURRENT_TIMESTAMP;
  `;

  return Number(result);
}

/**
 * 3. Mark uncollected orders as NO_SHOW after pickup window ends
 * For CASH orders, increments customer's noShowCount.
 */
export async function autoProcessNoShowOrders(): Promise<number> {
  const now = new Date();

  // Find uncollected orders past pickupEnd
  const overdueOrders = await prisma.order.findMany({
    where: {
      status: { in: ['CONFIRMED', 'READY_FOR_PICKUP'] },
      pickupEnd: { lt: now },
    },
    include: {
      customer: true,
    },
  });

  if (overdueOrders.length === 0) {
    return 0;
  }

  let markedCount = 0;

  for (const order of overdueOrders) {
    try {
      await prisma.$transaction(async (tx) => {
        const updated = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE "Order"
          SET 
            status = 'NO_SHOW',
            "cancellationReason" = 'Customer failed to collect order before window closed',
            "updatedAt" = CURRENT_TIMESTAMP
          WHERE id = ${order.id} AND status IN ('CONFIRMED', 'READY_FOR_PICKUP')
          RETURNING id;
        `;

        if (!updated || updated.length === 0) return;

        // If CASH payment, increment customer's noShowCount
        if (order.paymentMethod === 'CASH') {
          await tx.user.update({
            where: { id: order.customerId },
            data: { noShowCount: { increment: 1 } },
          });
        }

        // Audit log
        await tx.auditLog.create({
          data: {
            userId: order.customerId,
            action: 'ORDER_NO_SHOW',
            entityType: 'Order',
            entityId: order.id,
            details: JSON.stringify({
              orderNumber: order.orderNumber,
              pickupEnd: order.pickupEnd,
              paymentMethod: order.paymentMethod,
            }),
          },
        });

        markedCount++;
      });
    } catch (err) {
      logger.error('Error marking order as NO_SHOW', { orderId: order.id, err });
    }
  }

  return markedCount;
}

/**
 * Run full idempotent maintenance cleanup
 */
export async function runMaintenanceCleanup(): Promise<CronRunSummary> {
  const [expiredHoldsReleased, listingsAutoClosed, noShowOrdersMarked] = await Promise.all([
    releaseExpiredCheckoutHolds(),
    autoCloseExpiredListings(),
    autoProcessNoShowOrders(),
  ]);

  return {
    expiredHoldsReleased,
    listingsAutoClosed,
    noShowOrdersMarked,
  };
}
