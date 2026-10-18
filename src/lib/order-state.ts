// Order State Machine for BarakaUP Marketplace

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'READY_FOR_PICKUP'
  | 'COLLECTED'
  | 'CANCELLED'
  | 'EXPIRED';

export const ORDER_STATUSES: Record<OrderStatus, OrderStatus> = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  READY_FOR_PICKUP: 'READY_FOR_PICKUP',
  COLLECTED: 'COLLECTED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
};

// State transitions matrix
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED', 'EXPIRED'],
  CONFIRMED: ['READY_FOR_PICKUP', 'CANCELLED', 'EXPIRED'],
  READY_FOR_PICKUP: ['COLLECTED', 'CANCELLED', 'EXPIRED'], // Sellers can cancel if needed
  COLLECTED: [], // Terminal state
  CANCELLED: [], // Terminal state
  EXPIRED: [],   // Terminal state
};

/**
 * Checks if a transition between two statuses is permitted.
 */
export function isValidTransition(fromStatus: OrderStatus | string, toStatus: OrderStatus | string): boolean {
  const allowed = ALLOWED_TRANSITIONS[fromStatus as OrderStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus as OrderStatus);
}

/**
 * Asserts that a transition is valid; throws error if invalid.
 */
export function assertValidTransition(fromStatus: OrderStatus | string, toStatus: OrderStatus | string): void {
  if (!isValidTransition(fromStatus, toStatus)) {
    throw new Error(
      `INVALID_ORDER_TRANSITION: Cannot transition order from ${fromStatus} to ${toStatus}`
    );
  }
}

/**
 * Evaluates whether an order can be cancelled by the customer.
 * Allowed only if status is PENDING or CONFIRMED and current time is before pickupStart.
 */
export function canCustomerCancelOrder(
  status: OrderStatus | string,
  pickupStart: Date | string
): { canCancel: boolean; reason?: string } {
  if (status !== 'PENDING' && status !== 'CONFIRMED') {
    return {
      canCancel: false,
      reason: `Orders in '${status}' status cannot be cancelled.`,
    };
  }

  const pickupStartDate = pickupStart instanceof Date ? pickupStart : new Date(pickupStart);
  if (isNaN(pickupStartDate.getTime())) {
    return { canCancel: false, reason: 'Invalid pickup schedule.' };
  }

  const now = new Date();
  if (now >= pickupStartDate) {
    return {
      canCancel: false,
      reason: 'Order cannot be cancelled after the scheduled pickup window has started.',
    };
  }

  return { canCancel: true };
}

/**
 * Evaluates whether an order is eligible for pickup code verification.
 */
export function canVerifyPickup(status: OrderStatus | string): { canVerify: boolean; reason?: string } {
  if (status === 'COLLECTED') {
    return {
      canVerify: false,
      reason: 'This order has already been collected and cannot be collected twice.',
    };
  }

  if (status === 'CANCELLED') {
    return {
      canVerify: false,
      reason: 'This order was cancelled.',
    };
  }

  if (status !== 'READY_FOR_PICKUP' && status !== 'CONFIRMED') {
    return {
      canVerify: false,
      reason: `Order is currently in '${status}' status. It must be prepared and ready before verification.`,
    };
  }

  return { canVerify: true };
}
