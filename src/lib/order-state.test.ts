import { describe, it, expect } from 'vitest';
import {
  isValidTransition,
  assertValidTransition,
  canCustomerCancelOrder,
  canVerifyPickup,
} from './order-state';

describe('Order State Machine', () => {
  it('permits valid state progressions', () => {
    // Normal happy path: PENDING -> CONFIRMED -> READY_FOR_PICKUP -> COLLECTED
    expect(isValidTransition('PENDING', 'CONFIRMED')).toBe(true);
    expect(isValidTransition('CONFIRMED', 'READY_FOR_PICKUP')).toBe(true);
    expect(isValidTransition('READY_FOR_PICKUP', 'COLLECTED')).toBe(true);
  });

  it('permits cancellations from eligible states', () => {
    expect(isValidTransition('PENDING', 'CANCELLED')).toBe(true);
    expect(isValidTransition('CONFIRMED', 'CANCELLED')).toBe(true);
  });

  it('rejects invalid state progressions', () => {
    // Cannot skip directly from PENDING to COLLECTED
    expect(isValidTransition('PENDING', 'COLLECTED')).toBe(false);
    // Cannot collect after cancelled
    expect(isValidTransition('CANCELLED', 'COLLECTED')).toBe(false);
    // Terminal state COLLECTED has no transitions
    expect(isValidTransition('COLLECTED', 'PENDING')).toBe(false);
    expect(isValidTransition('COLLECTED', 'CANCELLED')).toBe(false);
    expect(isValidTransition('COLLECTED', 'COLLECTED')).toBe(false);
  });

  it('assertValidTransition throws on illegal transitions', () => {
    expect(() => assertValidTransition('COLLECTED', 'READY_FOR_PICKUP')).toThrow(
      /INVALID_ORDER_TRANSITION/
    );
  });

  it('enforces cancellation rules based on pickup window', () => {
    const futurePickup = new Date(Date.now() + 3600 * 1000); // 1 hour in future
    const pastPickup = new Date(Date.now() - 3600 * 1000);   // 1 hour in past

    // Can cancel if in PENDING and before pickupStart
    expect(canCustomerCancelOrder('PENDING', futurePickup).canCancel).toBe(true);
    expect(canCustomerCancelOrder('CONFIRMED', futurePickup).canCancel).toBe(true);

    // Cannot cancel after pickup window has begun
    expect(canCustomerCancelOrder('PENDING', pastPickup).canCancel).toBe(false);
    expect(canCustomerCancelOrder('READY_FOR_PICKUP', futurePickup).canCancel).toBe(false);
    expect(canCustomerCancelOrder('COLLECTED', futurePickup).canCancel).toBe(false);
  });

  it('prevents double collection and enforces collection readiness', () => {
    // Valid when ready for pickup or confirmed
    expect(canVerifyPickup('READY_FOR_PICKUP').canVerify).toBe(true);
    expect(canVerifyPickup('CONFIRMED').canVerify).toBe(true);

    // CRITICAL ACCEPTANCE: A collected order cannot be collected again!
    const collectedCheck = canVerifyPickup('COLLECTED');
    expect(collectedCheck.canVerify).toBe(false);
    expect(collectedCheck.reason).toContain('already been collected');

    // Cancelled orders cannot be collected
    expect(canVerifyPickup('CANCELLED').canVerify).toBe(false);
  });
});
