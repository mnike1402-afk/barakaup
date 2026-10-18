import { Prisma } from '@prisma/client';

export interface StockReservationItem {
  listingId: string;
  quantity: number;
}

export interface ReservationResultItem {
  id: string;
  title: string;
  remainingQuantity: number;
  status: string;
}

/**
 * Validates and atomically decrements stock for one or more items within a Prisma transaction
 * using an atomic conditional UPDATE:
 *
 * UPDATE "Listing"
 * SET quantity = quantity - $1,
 *     status = CASE WHEN (quantity - $1) = 0 THEN 'SOLD_OUT' ELSE status END,
 *     "updatedAt" = CURRENT_TIMESTAMP
 * WHERE id = $2 AND quantity >= $1 AND status = 'ACTIVE'
 * RETURNING id, title, quantity, status;
 *
 * This completely prevents race conditions and overselling under high concurrency.
 */
export async function reserveStockTransaction(
  tx: Prisma.TransactionClient,
  items: StockReservationItem[]
): Promise<ReservationResultItem[]> {
  const results: ReservationResultItem[] = [];

  for (const item of items) {
    if (!item.quantity || item.quantity <= 0) {
      throw new Error(`Quantity for item ${item.listingId} must be greater than zero`);
    }

    // Execute atomic conditional decrement query
    const rows = await tx.$queryRaw<Array<{
      id: string;
      title: string;
      quantity: number;
      status: string;
    }>>`
      UPDATE "Listing"
      SET 
        quantity = quantity - ${item.quantity},
        status = CASE WHEN (quantity - ${item.quantity}) = 0 THEN 'SOLD_OUT' ELSE status END,
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE id = ${item.listingId} 
        AND quantity >= ${item.quantity} 
        AND status = 'ACTIVE'
      RETURNING id, title, quantity, status;
    `;

    // If no row was updated, diagnose the exact reason to provide a clear error message
    if (!rows || rows.length === 0) {
      const listing = await tx.listing.findUnique({
        where: { id: item.listingId },
        select: { id: true, title: true, quantity: true, status: true },
      });

      if (!listing) {
        throw new Error(`Listing with ID "${item.listingId}" not found`);
      }

      if (listing.status !== 'ACTIVE') {
        throw new Error(
          `Listing "${listing.title}" is currently unavailable (${listing.status})`
        );
      }

      if (listing.quantity < item.quantity) {
        throw new Error(
          `Insufficient inventory for "${listing.title}". Requested: ${item.quantity}, Available: ${listing.quantity}`
        );
      }

      throw new Error(`Failed to reserve stock for "${listing.title}" due to concurrent update`);
    }

    const updated = rows[0];
    results.push({
      id: updated.id,
      title: updated.title,
      remainingQuantity: updated.quantity,
      status: updated.status,
    });
  }

  return results;
}

/**
 * Atomically cancels an order and restores inventory in a single database transaction.
 *
 * 1. Atomically updates Order status to 'CANCELLED':
 *    UPDATE "Order"
 *    SET status = 'CANCELLED', "cancelledAt" = CURRENT_TIMESTAMP, "cancellationReason" = $reason, "updatedAt" = CURRENT_TIMESTAMP
 *    WHERE id = $orderId AND status IN ('PENDING', 'CONFIRMED')
 *    RETURNING id;
 *
 *    If affected rows !== 1, aborts immediately without restoring inventory.
 *    This completely prevents race condition double-restock if multiple cancel requests arrive simultaneously.
 *
 * 2. Restores inventory quantity for each item and transitions status from SOLD_OUT to ACTIVE
 *    ONLY IF the listing has NOT expired (pickupEnd > CURRENT_TIMESTAMP) and has NOT been
 *    suspended or inactivated by merchant/admin (status NOT IN ('SUSPENDED', 'INACTIVE', 'EXPIRED')).
 */
export async function cancelOrderAndRestoreStock(
  tx: Prisma.TransactionClient,
  orderId: string,
  cancellationReason: string = 'Order cancelled'
): Promise<{ orderId: string; restoredItemsCount: number }> {
  // Fetch order items to know what items and quantities to restore
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { orderItems: true },
  });

  if (!order) {
    throw new Error(`Order ${orderId} not found`);
  }

  // Atomic conditional transition on Order
  const updatedOrders = await tx.$queryRaw<Array<{ id: string }>>`
    UPDATE "Order"
    SET 
      status = 'CANCELLED',
      "cancelledAt" = CURRENT_TIMESTAMP,
      "cancellationReason" = ${cancellationReason},
      "refundStatus" = CASE WHEN "paymentStatus" = 'PAID' OR status = 'PAID' THEN 'COMPLETED' ELSE "refundStatus" END,
      "refundAmount" = CASE WHEN "paymentStatus" = 'PAID' OR status = 'PAID' THEN "totalDiscounted" ELSE "refundAmount" END,
      "refundedAt" = CASE WHEN "paymentStatus" = 'PAID' OR status = 'PAID' THEN CURRENT_TIMESTAMP ELSE "refundedAt" END,
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE id = ${orderId} AND status IN ('CREATED', 'PAID', 'CONFIRMED', 'PENDING')
    RETURNING id;
  `;

  if (!updatedOrders || updatedOrders.length !== 1) {
    throw new Error(
      `Cannot cancel order ${orderId}: current status is '${order.status}' (must be CREATED, PAID, CONFIRMED, or PENDING)`
    );
  }

  // Update payment transaction record to REFUNDED if was paid
  if (order.paymentStatus === 'PAID' || order.status === 'PAID') {
    await tx.$executeRaw`
      UPDATE "PaymentTransaction"
      SET status = 'REFUNDED', "updatedAt" = CURRENT_TIMESTAMP
      WHERE "orderId" = ${orderId};
    `;
  }

  // Atomically restore quantity for each item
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

  return { orderId, restoredItemsCount: order.orderItems.length };
}

/**
 * Backward-compatible wrapper for atomic cancellation and stock restoration.
 */
export async function restoreStockTransaction(
  tx: Prisma.TransactionClient,
  orderId: string,
  cancellationReason: string = 'Order cancelled'
): Promise<void> {
  await cancelOrderAndRestoreStock(tx, orderId, cancellationReason);
}

