import { describe, it, expect } from 'vitest';
import {
  ORDER_STATUSES,
  ALLOWED_TRANSITIONS,
  isValidTransition,
  assertValidTransition,
  canCustomerCancelOrder,
  canVerifyPickup,
  OrderStatus,
} from './order-state';

describe('Unified Order State Machine', () => {
  const allStatuses: OrderStatus[] = [
    'CREATED',
    'PAID',
    'CONFIRMED',
    'READY_FOR_PICKUP',
    'COMPLETED',
    'CANCELLED',
    'EXPIRED',
    'NO_SHOW',
    'DISPUTED',
  ];

  describe('Allowed Transitions (Happy Paths & Valid Exceptions)', () => {
    it('allows CREATED -> PAID (online payment)', () => {
      expect(isValidTransition('CREATED', 'PAID')).toBe(true);
    });

    it('allows CREATED -> CONFIRMED (cash order)', () => {
      expect(isValidTransition('CREATED', 'CONFIRMED')).toBe(true);
    });

    it('allows CREATED -> EXPIRED (10-minute hold elapsed)', () => {
      expect(isValidTransition('CREATED', 'EXPIRED')).toBe(true);
    });

    it('allows CREATED -> CANCELLED (customer abandoned)', () => {
      expect(isValidTransition('CREATED', 'CANCELLED')).toBe(true);
    });

    it('allows PAID -> READY_FOR_PICKUP', () => {
      expect(isValidTransition('PAID', 'READY_FOR_PICKUP')).toBe(true);
    });

    it('allows CONFIRMED -> READY_FOR_PICKUP', () => {
      expect(isValidTransition('CONFIRMED', 'READY_FOR_PICKUP')).toBe(true);
    });

    it('allows READY_FOR_PICKUP -> COMPLETED (QR/PIN handover)', () => {
      expect(isValidTransition('READY_FOR_PICKUP', 'COMPLETED')).toBe(true);
    });

    it('allows READY_FOR_PICKUP -> NO_SHOW (window ended uncollected)', () => {
      expect(isValidTransition('READY_FOR_PICKUP', 'NO_SHOW')).toBe(true);
    });

    it('allows READY_FOR_PICKUP -> CANCELLED (merchant emergency cancel with refund)', () => {
      expect(isValidTransition('READY_FOR_PICKUP', 'CANCELLED')).toBe(true);
    });

    it('allows COMPLETED -> DISPUTED (quality/safety grievance)', () => {
      expect(isValidTransition('COMPLETED', 'DISPUTED')).toBe(true);
    });

    it('allows DISPUTED -> COMPLETED (dispute resolved in seller favor)', () => {
      expect(isValidTransition('DISPUTED', 'COMPLETED')).toBe(true);
    });

    it('allows DISPUTED -> CANCELLED (dispute resolved in buyer favor with refund)', () => {
      expect(isValidTransition('DISPUTED', 'CANCELLED')).toBe(true);
    });
  });

  describe('Disallowed Transitions (Strict Security Violations)', () => {
    it('blocks jumping directly from CREATED to COMPLETED without payment/pickup', () => {
      expect(isValidTransition('CREATED', 'COMPLETED')).toBe(false);
      expect(() => assertValidTransition('CREATED', 'COMPLETED')).toThrowError(/INVALID_ORDER_TRANSITION/);
    });

    it('blocks jumping directly from CREATED to READY_FOR_PICKUP without payment', () => {
      expect(isValidTransition('CREATED', 'READY_FOR_PICKUP')).toBe(false);
      expect(() => assertValidTransition('CREATED', 'READY_FOR_PICKUP')).toThrowError();
    });

    it('blocks transitioning from terminal CANCELLED state to any other state', () => {
      for (const target of allStatuses) {
        expect(isValidTransition('CANCELLED', target)).toBe(false);
        expect(() => assertValidTransition('CANCELLED', target)).toThrowError();
      }
    });

    it('blocks transitioning from terminal EXPIRED state to COMPLETED or PAID', () => {
      expect(isValidTransition('EXPIRED', 'PAID')).toBe(false);
      expect(isValidTransition('EXPIRED', 'COMPLETED')).toBe(false);
      expect(isValidTransition('EXPIRED', 'READY_FOR_PICKUP')).toBe(false);
    });

    it('blocks resurrecting a COMPLETED order back to CREATED or PAID', () => {
      expect(isValidTransition('COMPLETED', 'CREATED')).toBe(false);
      expect(isValidTransition('COMPLETED', 'PAID')).toBe(false);
      expect(isValidTransition('COMPLETED', 'READY_FOR_PICKUP')).toBe(false);
    });
  });

  describe('Customer Cancellation Policy', () => {
    it('allows cancellation for PAID or CONFIRMED orders before pickupStart', () => {
      const future = new Date(Date.now() + 3600000); // 1 hour in future
      expect(canCustomerCancelOrder('PAID', future).canCancel).toBe(true);
      expect(canCustomerCancelOrder('CONFIRMED', future).canCancel).toBe(true);
    });

    it('disallows cancellation after pickup window has started', () => {
      const past = new Date(Date.now() - 3600000); // 1 hour ago
      const res = canCustomerCancelOrder('PAID', past);
      expect(res.canCancel).toBe(false);
      expect(res.reason).toMatch(/pickup window has started/);
    });

    it('disallows cancellation for orders in READY_FOR_PICKUP or COMPLETED status', () => {
      const future = new Date(Date.now() + 3600000);
      expect(canCustomerCancelOrder('READY_FOR_PICKUP', future).canCancel).toBe(false);
      expect(canCustomerCancelOrder('COMPLETED', future).canCancel).toBe(false);
    });
  });

  describe('Pickup Verification Readiness', () => {
    it('permits verification when READY_FOR_PICKUP', () => {
      expect(canVerifyPickup('READY_FOR_PICKUP').canVerify).toBe(true);
    });

    it('rejects double collection for already COMPLETED orders', () => {
      const res = canVerifyPickup('COMPLETED');
      expect(res.canVerify).toBe(false);
      expect(res.reason).toMatch(/already been (collected|completed)/);
    });

    it('rejects verification for CANCELLED or EXPIRED orders', () => {
      expect(canVerifyPickup('CANCELLED').canVerify).toBe(false);
      expect(canVerifyPickup('EXPIRED').canVerify).toBe(false);
      expect(canVerifyPickup('NO_SHOW').canVerify).toBe(false);
    });
  });
});
