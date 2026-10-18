import { describe, it, expect } from 'vitest';
import {
  generatePickupCode,
  isValidPickupCode,
  normalizePickupCode,
  generatePinCode,
  generateQrToken,
  verifyQrToken,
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
});

