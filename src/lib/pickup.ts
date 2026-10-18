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

/**
 * Generates a 4-digit verbal PIN for rapid, accessible counter verification (e.g. "4821").
 */
export function generatePinCode(): string {
  return crypto.randomInt(1000, 10000).toString();
}

/**
 * Generates an HMAC SHA-256 signed QR pickup token bound to a specific order ID with an expiration timestamp.
 * Format: `<orderId>.<expiresAt>.<hmacSignature>`
 */
export function generateQrToken(
  orderId: string,
  ttlSeconds: number = 86400, // 24 hours default
  secret: string = process.env.QR_HMAC_SECRET || process.env.JWT_SECRET || 'barakaup-qr-hmac-default-secret-key-32'
): string {
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${orderId}.${expiresAt}`;
  const hmac = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${hmac}`;
}

export interface VerifyQrTokenResult {
  valid: boolean;
  orderId?: string;
  reason?: 'MALFORMED_TOKEN' | 'ORDER_MISMATCH' | 'TOKEN_EXPIRED' | 'INVALID_SIGNATURE';
}

/**
 * Cryptographically verifies an HMAC signed QR token:
 * - Validates format structure (<orderId>.<expiresAt>.<signature>)
 * - Asserts token belongs to the claimed order ID
 * - Asserts token has not expired
 * - Verifies cryptographic signature in constant time (timingSafeEqual) to prevent timing attacks.
 */
export function verifyQrToken(
  expectedOrderId: string,
  token: string,
  secret: string = process.env.QR_HMAC_SECRET || process.env.JWT_SECRET || 'barakaup-qr-hmac-default-secret-key-32'
): VerifyQrTokenResult {
  if (!token || typeof token !== 'string') {
    return { valid: false, reason: 'MALFORMED_TOKEN' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { valid: false, reason: 'MALFORMED_TOKEN' };
  }

  const [tokenOrderId, expiresAtStr, receivedSignature] = parts;

  // 1. Assert order binding
  if (tokenOrderId !== expectedOrderId) {
    return { valid: false, reason: 'ORDER_MISMATCH' };
  }

  // 2. Assert expiration
  const expiresAt = parseInt(expiresAtStr, 10);
  if (isNaN(expiresAt) || Math.floor(Date.now() / 1000) > expiresAt) {
    return { valid: false, reason: 'TOKEN_EXPIRED' };
  }

  // 3. Constant-time HMAC signature verification
  const payload = `${tokenOrderId}.${expiresAtStr}`;
  const expectedSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'hex');
  const receivedBuffer = Buffer.from(receivedSignature, 'hex');

  if (expectedBuffer.length !== receivedBuffer.length) {
    return { valid: false, reason: 'INVALID_SIGNATURE' };
  }

  if (!crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
    return { valid: false, reason: 'INVALID_SIGNATURE' };
  }

  return { valid: true, orderId: tokenOrderId };
}

export const MAX_PIN_ATTEMPTS = 5;

/**
 * Atomically verifies a 4-digit PIN against an order.
 * If the PIN is incorrect, atomically increments failedPinAttempts and locks the PIN upon reaching MAX_PIN_ATTEMPTS.
 * Uses atomic SQL conditional update to completely eliminate brute-force concurrency race conditions.
 */
export async function verifyPinAttemptAtomic(
  tx: any, // Prisma.TransactionClient
  orderId: string,
  enteredPin: string
): Promise<{ success: boolean; isLocked: boolean; remainingAttempts: number; reason?: string }> {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: { id: true, pinCode: true, failedPinAttempts: true, isPinLocked: true },
  });

  if (!order) {
    return { success: false, isLocked: false, remainingAttempts: 0, reason: 'ORDER_NOT_FOUND' };
  }

  if (order.isPinLocked || order.failedPinAttempts >= MAX_PIN_ATTEMPTS) {
    return { success: false, isLocked: true, remainingAttempts: 0, reason: 'PIN_LOCKED' };
  }

  // Constant-time PIN comparison
  const expectedPinBuf = Buffer.from(String(order.pinCode || '').padStart(4, '0'));
  const enteredPinBuf = Buffer.from(String(enteredPin || '').padStart(4, '0'));

  const isMatch =
    expectedPinBuf.length === enteredPinBuf.length &&
    crypto.timingSafeEqual(expectedPinBuf, enteredPinBuf);

  if (isMatch) {
    return {
      success: true,
      isLocked: false,
      remainingAttempts: Math.max(0, MAX_PIN_ATTEMPTS - order.failedPinAttempts),
    };
  }

  // Wrong PIN: execute atomic increment with conditional lock
  const updated = await tx.$queryRaw<Array<{ failedPinAttempts: number; isPinLocked: boolean }>>`
    UPDATE "Order"
    SET 
      "failedPinAttempts" = "failedPinAttempts" + 1,
      "isPinLocked" = CASE WHEN "failedPinAttempts" + 1 >= ${MAX_PIN_ATTEMPTS} THEN true ELSE "isPinLocked" END,
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE id = ${orderId} AND "isPinLocked" = false
    RETURNING "failedPinAttempts", "isPinLocked";
  `;

  if (!updated || updated.length === 0) {
    return { success: false, isLocked: true, remainingAttempts: 0, reason: 'PIN_LOCKED' };
  }

  const current = updated[0];
  const remaining = Math.max(0, MAX_PIN_ATTEMPTS - current.failedPinAttempts);

  return {
    success: false,
    isLocked: current.isPinLocked,
    remainingAttempts: remaining,
    reason: current.isPinLocked ? 'PIN_LOCKED' : 'INCORRECT_PIN',
  };
}

