// BarakaUP Pricing Engine
// Enforces 30% to 50% food surplus discounts and integer UZS minor units.

export const MIN_DISCOUNT_PERCENTAGE = 30;
export const MAX_DISCOUNT_PERCENTAGE = 50;
export const MIN_ORIGINAL_PRICE_UZS = 1000;
export const MAX_ORIGINAL_PRICE_UZS = 10000000; // 10 million UZS limit for sanity

export interface PriceCalculationResult {
  originalPrice: number;
  discountPercentage: number;
  discountedPrice: number;
  savings: number;
}

/**
 * Validates that the discount is within the mandated 30% to 50% surplus range.
 */
export function validateDiscountPercentage(discount: number): boolean {
  if (typeof discount !== 'number' || isNaN(discount) || !isFinite(discount)) {
    return false;
  }
  return (
    Number.isInteger(discount) &&
    discount >= MIN_DISCOUNT_PERCENTAGE &&
    discount <= MAX_DISCOUNT_PERCENTAGE
  );
}

/**
 * Validates the original price.
 */
export function validateOriginalPrice(price: number): boolean {
  if (typeof price !== 'number' || isNaN(price) || !isFinite(price)) {
    return false;
  }
  return Number.isInteger(price) && price >= MIN_ORIGINAL_PRICE_UZS && price <= MAX_ORIGINAL_PRICE_UZS;
}

/**
 * Calculates the discounted price strictly on the server.
 * Rounds to nearest integer UZS.
 */
export function calculateDiscountedPrice(originalPrice: number, discountPercentage: number): number {
  if (!validateOriginalPrice(originalPrice)) {
    throw new Error(`Original price must be an integer >= ${MIN_ORIGINAL_PRICE_UZS} UZS`);
  }
  if (!validateDiscountPercentage(discountPercentage)) {
    throw new Error(`Discount percentage must be an integer between ${MIN_DISCOUNT_PERCENTAGE}% and ${MAX_DISCOUNT_PERCENTAGE}%`);
  }

  // Exact server computation
  const discounted = Math.round(originalPrice * (1 - discountPercentage / 100));
  return Math.max(1, discounted);
}

/**
 * Safely calculates discount percentage from original and discounted prices.
 * Returns 0 if invalid or division by zero.
 */
export function calculateDiscountPercentage(originalPrice: number, discountedPrice: number): number {
  if (!originalPrice || originalPrice <= 0 || !discountedPrice || discountedPrice < 0) {
    return 0;
  }
  if (discountedPrice >= originalPrice) {
    return 0;
  }
  const pct = Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
  return Math.max(0, Math.min(100, pct));
}

/**
 * Calculates full price breakdown including savings.
 */
export function calculatePriceBreakdown(originalPrice: number, discountPercentage: number): PriceCalculationResult {
  const discountedPrice = calculateDiscountedPrice(originalPrice, discountPercentage);
  const savings = Math.max(0, originalPrice - discountedPrice);

  return {
    originalPrice,
    discountPercentage,
    discountedPrice,
    savings,
  };
}

/**
 * Formats integer UZS into local human-friendly string (e.g. "35 000 so'm").
 * Handles null, undefined, NaN, Infinity safely.
 */
export function formatUZS(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount) || !isFinite(amount)) {
    return "0 so'm";
  }
  const isNegative = amount < 0;
  const absAmount = Math.abs(Math.round(amount));
  const formatted = absAmount
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  return isNegative ? `-${formatted} so'm` : `${formatted} so'm`;
}
