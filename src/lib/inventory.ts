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
 * Atomically restores stock when an order is cancelled.
 * Automatically switches status from SOLD_OUT back to ACTIVE.
 * Idempotency safeguard: Checks that the order is actually in a cancellable state.
 */
export async function restoreStockTransaction(
  tx: Prisma.TransactionClient,
  orderId: string
): Promise<void> {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { orderItems: true },
  });

  if (!order) {
    throw new Error(`Order ${orderId} not found`);
  }

  // If already cancelled, do not restore stock again (idempotency guard)
  if (order.status === 'CANCELLED') {
    return;
  }

  for (const item of order.orderItems) {
    await tx.$executeRaw`
      UPDATE "Listing"
      SET 
        quantity = quantity + ${item.quantity},
        status = CASE WHEN status = 'SOLD_OUT' THEN 'ACTIVE' ELSE status END,
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE id = ${item.listingId};
    `;
  }
}
