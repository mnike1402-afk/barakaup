import { describe, it, expect } from 'vitest';
import {
  generatePickupCode,
  isValidPickupCode,
  normalizePickupCode,
  generatePinCode,
  generateQrToken,
  verifyQrToken,
  verifyPinAttemptAtomic,
  MAX_PIN_ATTEMPTS,
} from './pickup';

describe('Pickup Code Service', () => {
  it('generates a valid pickup code with BUP- prefix and 4 uppercase chars', () => {
    const code = generatePickupCode();
    expect(code).toMatch(/^BUP-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
    expect(isValidPickupCode(code)).toBe(true);
  });

  it('generates distinct codes', () => {
    const codes = new Set<string>();
    for (let i = 0; i < 50; i++) {
      codes.add(generatePickupCode());
    }
    expect(codes.size).toBe(50);
  });

  it('validates pickup code format', () => {
    expect(isValidPickupCode('BUP-9A4K')).toBe(true);
    expect(isValidPickupCode('BUP-XXXX')).toBe(true);
    expect(isValidPickupCode('BUP-1234')).toBe(false); // 1 is excluded
    expect(isValidPickupCode('INVALID')).toBe(false);
    expect(isValidPickupCode('')).toBe(false);
  });

  it('normalizes customer input codes', () => {
    expect(normalizePickupCode('bup-9a4k')).toBe('BUP-9A4K');
    expect(normalizePickupCode(' 9A4K ')).toBe('BUP-9A4K');
    expect(normalizePickupCode('BUP-9A4K')).toBe('BUP-9A4K');
  });

  describe('4-Digit Verbal PIN Code', () => {
    it('generates a 4-digit numeric verbal PIN', () => {
      const pin = generatePinCode();
      expect(pin).toMatch(/^\d{4}$/);
      const num = parseInt(pin, 10);
      expect(num).toBeGreaterThanOrEqual(1000);
      expect(num).toBeLessThan(10000);
    });
  });

  describe('HMAC Signed QR Tokens', () => {
    const testOrderId = 'order_bup_1001';
    const testSecret = 'test-secret-key-32-chars-long-12345';

    it('generates and verifies a valid QR token', () => {
      const token = generateQrToken(testOrderId, 3600, testSecret);
      const result = verifyQrToken(testOrderId, token, testSecret);
      expect(result.valid).toBe(true);
      expect(result.orderId).toBe(testOrderId);
    });

    it('rejects a QR token intended for a different order ID', () => {
      const token = generateQrToken('different_order_999', 3600, testSecret);
      const result = verifyQrToken(testOrderId, token, testSecret);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('ORDER_MISMATCH');
    });

    it('rejects an expired QR token', () => {
      // Token expired 10 seconds ago
      const token = generateQrToken(testOrderId, -10, testSecret);
      const result = verifyQrToken(testOrderId, token, testSecret);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('TOKEN_EXPIRED');
    });

    it('rejects a tampered QR token (cryptographic signature mismatch)', () => {
      const token = generateQrToken(testOrderId, 3600, testSecret);
      const parts = token.split('.');
      // Tamper payload or signature
      const tampered = `${parts[0]}.${parts[1]}.${'a'.repeat(parts[2].length)}`;
      const result = verifyQrToken(testOrderId, tampered, testSecret);
      expect(result.valid).toBe(false);
      expect(result.reason).toBe('INVALID_SIGNATURE');
    });

    it('rejects malformed token strings', () => {
      expect(verifyQrToken(testOrderId, 'not.a.valid.token.parts', testSecret).valid).toBe(false);
      expect(verifyQrToken(testOrderId, '', testSecret).valid).toBe(false);
    });
  });

  describe('Atomic PIN Verification (verifyPinAttemptAtomic)', () => {
    function createMockTx(initialPin: string = '4821', initialFailed: number = 0, initialLocked: boolean = false) {
      const state = {
        pinCode: initialPin,
        failedPinAttempts: initialFailed,
        isPinLocked: initialLocked,
        updateCallCount: 0,
      };

      const mockTx = {
        order: {
          findUnique: async () => ({
            id: 'order_123',
            pinCode: state.pinCode,
            failedPinAttempts: state.failedPinAttempts,
            isPinLocked: state.isPinLocked,
          }),
        },
        $queryRaw: async () => {
          state.updateCallCount += 1;
          state.failedPinAttempts += 1;
          if (state.failedPinAttempts >= 5) {
            state.isPinLocked = true;
          }
          return [{ failedPinAttempts: state.failedPinAttempts, isPinLocked: state.isPinLocked }];
        },
        getState: () => state,
      };

      return mockTx;
    }

    it('does NOT increment failedPinAttempts and returns success: true when entered PIN is correct', async () => {
      const tx = createMockTx('4821', 0, false);
      const res = await verifyPinAttemptAtomic(tx as any, 'order_123', '4821');

      expect(res.success).toBe(true);
      expect(res.isLocked).toBe(false);
      expect(res.remainingAttempts).toBe(5);
      // Atomic UPDATE must NOT be triggered
      expect(tx.getState().updateCallCount).toBe(0);
      expect(tx.getState().failedPinAttempts).toBe(0);
    });

    it('atomically increments failedPinAttempts and decreases remaining attempts when PIN is incorrect', async () => {
      const tx = createMockTx('4821', 0, false);
      const res = await verifyPinAttemptAtomic(tx as any, 'order_123', '0000');

      expect(res.success).toBe(false);
      expect(res.isLocked).toBe(false);
      expect(res.remainingAttempts).toBe(4);
      expect(res.reason).toBe('INCORRECT_PIN');
      // Atomic UPDATE must have been called exactly once
      expect(tx.getState().updateCallCount).toBe(1);
      expect(tx.getState().failedPinAttempts).toBe(1);
    });

    it('locks order after 5 failed attempts and blocks subsequent checks', async () => {
      const tx = createMockTx('4821', 4, false); // Already failed 4 times
      const res5 = await verifyPinAttemptAtomic(tx as any, 'order_123', '0000'); // 5th failure

      expect(res5.success).toBe(false);
      expect(res5.isLocked).toBe(true);
      expect(res5.remainingAttempts).toBe(0);
      expect(res5.reason).toBe('PIN_LOCKED');
      expect(tx.getState().failedPinAttempts).toBe(5);

      // 6th attempt (even with correct PIN) must be rejected because PIN is locked
      const res6 = await verifyPinAttemptAtomic(tx as any, 'order_123', '4821');
      expect(res6.success).toBe(false);
      expect(res6.isLocked).toBe(true);
      expect(res6.reason).toBe('PIN_LOCKED');
    });
  });

  describe('MAX_PIN_ATTEMPTS Parity and Documentation Enforcement', () => {
    it('defines MAX_PIN_ATTEMPTS as exactly 5', () => {
      expect(MAX_PIN_ATTEMPTS).toBe(5);
    });

    it('enforces that documentation files strictly declare MAX_PIN_ATTEMPTS = 5 and fail on drift', async () => {
      const fs = await import('fs');
      const path = await import('path');

      const docFiles = [
        'docs/api.md',
        'docs/architecture.md',
        'docs/security-review.md',
      ];

      for (const relPath of docFiles) {
        const fullPath = path.resolve(process.cwd(), relPath);
        expect(fs.existsSync(fullPath)).toBe(true);
        const text = fs.readFileSync(fullPath, 'utf8');

        // Must explicitly document 5 attempts or MAX_PIN_ATTEMPTS = 5
        expect(text).toMatch(/5 (failed PIN attempts|consecutive failed attempts|attempts, MAX_PIN_ATTEMPTS = 5)/);
        // Must NOT contain outdated "3 failed PIN attempts" or "3 consecutive failed attempts"
        expect(text).not.toContain('3 failed PIN attempts');
        expect(text).not.toContain('3 consecutive failed attempts');
      }
    });
  });
});

