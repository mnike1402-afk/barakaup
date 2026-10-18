import crypto from 'crypto';

// Non-ambiguous character set (no 0, O, 1, I)
const CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates a unique, tamper-resistant pickup code.
 * Format: BUP-XXXX (e.g. BUP-8K4M)
 */
export function generatePickupCode(): string {
  const bytes = crypto.randomBytes(4);
  let code = 'BUP-';
  for (let i = 0; i < 4; i++) {
    const index = bytes[i] % CODE_CHARS.length;
    code += CODE_CHARS[index];
  }
  return code;
}

/**
 * Validates the format of a customer pickup code.
 */
export function isValidPickupCode(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  const normalized = normalizePickupCode(code);
  const regex = /^BUP-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/;
  return regex.test(normalized);
}

/**
 * Normalizes user-entered pickup code (handles lowercase, spaces, dashes, missing BUP- prefix).
 * Examples:
 *   "bup-8k4m" -> "BUP-8K4M"
 *   "bup 8k4m" -> "BUP-8K4M"
 *   "bup8k4m"  -> "BUP-8K4M"
 *   "8K4M"     -> "BUP-8K4M"
 */
export function normalizePickupCode(input: string): string {
  if (!input || typeof input !== 'string') return '';
  let cleaned = input.trim().toUpperCase().replace(/[\s_]+/g, '-');

  // If user typed without prefix, e.g. "8K4M"
  if (/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(cleaned)) {
    return `BUP-${cleaned}`;
  }

  // If user typed "BUP8K4M"
  if (/^BUP[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(cleaned)) {
    return `BUP-${cleaned.slice(3)}`;
  }

  // If user typed "BUP--8K4M"
  cleaned = cleaned.replace(/^BUP-+/, 'BUP-');

  return cleaned;
}
