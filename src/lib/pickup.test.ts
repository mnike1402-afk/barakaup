import { describe, it, expect } from 'vitest';
import {
  generatePickupCode,
  isValidPickupCode,
  normalizePickupCode,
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
});
