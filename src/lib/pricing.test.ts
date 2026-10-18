import { describe, it, expect } from 'vitest';
import {
  calculateDiscountedPrice,
  calculatePriceBreakdown,
  validateDiscountPercentage,
  validateOriginalPrice,
  formatUZS,
  MIN_DISCOUNT_PERCENTAGE,
  MAX_DISCOUNT_PERCENTAGE,
} from './pricing';

describe('Pricing Engine', () => {
  it('validates discounts strictly between 30% and 50%', () => {
    expect(validateDiscountPercentage(30)).toBe(true);
    expect(validateDiscountPercentage(40)).toBe(true);
    expect(validateDiscountPercentage(50)).toBe(true);

    expect(validateDiscountPercentage(29)).toBe(false);
    expect(validateDiscountPercentage(51)).toBe(false);
    expect(validateDiscountPercentage(0)).toBe(false);
    expect(validateDiscountPercentage(35.5)).toBe(false); // only integers
  });

  it('validates original prices >= 1,000 UZS', () => {
    expect(validateOriginalPrice(1000)).toBe(true);
    expect(validateOriginalPrice(45000)).toBe(true);
    expect(validateOriginalPrice(999)).toBe(false);
    expect(validateOriginalPrice(-5000)).toBe(false);
  });

  it('calculates discounted prices accurately in integer UZS', () => {
    // 50,000 UZS at 40% discount -> 30,000 UZS
    expect(calculateDiscountedPrice(50000, 40)).toBe(30000);

    // 25,000 UZS at 30% discount -> 17,500 UZS
    expect(calculateDiscountedPrice(25000, 30)).toBe(17500);

    // 25,000 UZS at 50% discount -> 12,500 UZS
    expect(calculateDiscountedPrice(25000, 50)).toBe(12500);

    // 33,333 UZS at 35% discount -> Math.round(33333 * 0.65) = 21666
    expect(calculateDiscountedPrice(33333, 35)).toBe(21666);
  });

  it('throws when discount is out of bounds', () => {
    expect(() => calculateDiscountedPrice(50000, 20)).toThrow(/between 30% and 50%/);
    expect(() => calculateDiscountedPrice(50000, 60)).toThrow(/between 30% and 50%/);
  });

  it('calculates savings correctly', () => {
    const breakdown = calculatePriceBreakdown(60000, 45);
    expect(breakdown.originalPrice).toBe(60000);
    expect(breakdown.discountPercentage).toBe(45);
    expect(breakdown.discountedPrice).toBe(33000);
    expect(breakdown.savings).toBe(27000);
  });

  it('formats Uzbek Som currency properly', () => {
    expect(formatUZS(35000)).toBe("35 000 so'm");
    expect(formatUZS(1250000)).toBe("1 250 000 so'm");
    expect(formatUZS(0)).toBe("0 so'm");
  });
});
