// Order State Machine for BarakaUP Marketplace
// Lifecycle: CREATED -> PAID (or CONFIRMED for CASH) -> READY_FOR_PICKUP -> COMPLETED;
// Terminal & exception states: CANCELLED, EXPIRED, NO_SHOW, DISPUTED.

export type OrderStatus =
  | 'CREATED'
  | 'PAID'
  | 'CONFIRMED'
  | 'READY_FOR_PICKUP'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'NO_SHOW'
  | 'DISPUTED';

export const ORDER_STATUSES: Record<OrderStatus, OrderStatus> = {
  CREATED: 'CREATED',
  PAID: 'PAID',
  CONFIRMED: 'CONFIRMED',
  READY_FOR_PICKUP: 'READY_FOR_PICKUP',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
  NO_SHOW: 'NO_SHOW',
  DISPUTED: 'DISPUTED',
};

// Comprehensive transition matrix
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  // 1. Initial 10-minute inventory hold upon checkout
  CREATED: ['PAID', 'CONFIRMED', 'EXPIRED', 'CANCELLED'],

  // 2. Paid online via Click, Payme, Uzum
  PAID: ['READY_FOR_PICKUP', 'CANCELLED', 'DISPUTED'],

  // 3. Confirmed cash order
  CONFIRMED: ['READY_FOR_PICKUP', 'CANCELLED', 'DISPUTED'],

  // 4. Kitchen packaged surplus, awaiting customer arrival
  READY_FOR_PICKUP: ['COMPLETED', 'NO_SHOW', 'CANCELLED', 'DISPUTED'],

  // 5. Successful handover verified via QR/PIN (terminal, except customer dispute window)
  COMPLETED: ['DISPUTED'],

  // 6. Terminal states
  CANCELLED: [],
  EXPIRED: [],
  NO_SHOW: ['DISPUTED'], // Customer may dispute if merchant marked no-show erroneously

  // 7. Dispute investigation
  DISPUTED: ['COMPLETED', 'CANCELLED'],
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
 * Permitted in CREATED, PAID, or CONFIRMED state before pickupStart.
 */
export function canCustomerCancelOrder(
  status: OrderStatus | string,
  pickupStart: Date | string
): { canCancel: boolean; reason?: string } {
  const cancellableStates = ['CREATED', 'PAID', 'CONFIRMED', 'PENDING'];
  if (!cancellableStates.includes(status)) {
    return {
      canCancel: false,
      reason: `Orders in '${status}' status cannot be cancelled by customer.`,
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
 * Only orders in READY_FOR_PICKUP (or CONFIRMED/PAID grace) can be completed.
 */
export function canVerifyPickup(status: OrderStatus | string): { canVerify: boolean; reason?: string } {
  if (status === 'COMPLETED' || status === 'COLLECTED') {
    return {
      canVerify: false,
      reason: 'This order has already been collected and completed.',
    };
  }

  if (status === 'CANCELLED') {
    return {
      canVerify: false,
      reason: 'This order was cancelled.',
    };
  }

  if (status === 'EXPIRED') {
    return {
      canVerify: false,
      reason: 'This order reservation has expired.',
    };
  }

  if (status === 'NO_SHOW') {
    return {
      canVerify: false,
      reason: 'This order was marked as uncollected (no-show).',
    };
  }

  if (status !== 'READY_FOR_PICKUP' && status !== 'PAID' && status !== 'CONFIRMED') {
    return {
      canVerify: false,
      reason: `Order is in status '${status}' and cannot be picked up yet.`,
    };
  }

  return { canVerify: true };
}
