import { Prisma } from '@prisma/client';

export interface StockReservationItem {
  listingId: string;
  quantity: number;
}

/**
 * Validates and atomically decrements stock for one or more items within a Prisma transaction.
 * Automatically marks listings as SOLD_OUT when quantity reaches 0.
 * Throws an informative error if requested quantity exceeds available stock or if listing is not active.
 */
export async function reserveStockTransaction(
  tx: Prisma.TransactionClient,
  items: StockReservationItem[]
) {
  for (const item of items) {
    if (!item.quantity || item.quantity <= 0) {
      throw new Error(`Quantity for item ${item.listingId} must be greater than zero`);
    }

    // Retrieve fresh listing record with lock/transaction semantics
    const listing = await tx.listing.findUnique({
      where: { id: item.listingId },
    });

    if (!listing) {
      throw new Error(`Listing with ID ${item.listingId} not found`);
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

    const newQuantity = listing.quantity - item.quantity;
    const newStatus = newQuantity === 0 ? 'SOLD_OUT' : 'ACTIVE';

    await tx.listing.update({
      where: { id: item.listingId },
      data: {
        quantity: newQuantity,
        status: newStatus,
      },
    });
  }
}

/**
 * Atomically restores stock when an order is cancelled.
 * Automatically switches status from SOLD_OUT back to ACTIVE if stock is restored.
 * Idempotency safeguard: Checks that the order is actually in a cancellable state.
 */
export async function restoreStockTransaction(
  tx: Prisma.TransactionClient,
  orderId: string
) {
  // Fresh check inside the transaction to prevent double restoration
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
    const listing = await tx.listing.findUnique({
      where: { id: item.listingId },
    });

    if (listing) {
      const restoredQuantity = listing.quantity + item.quantity;
      const newStatus = listing.status === 'SOLD_OUT' ? 'ACTIVE' : listing.status;

      await tx.listing.update({
        where: { id: listing.id },
        data: {
          quantity: restoredQuantity,
          status: newStatus,
        },
      });
    }
  }
}
