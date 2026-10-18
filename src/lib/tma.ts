import crypto from 'crypto';
import { logger } from './logger';

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export interface VerifyTelegramInitDataResult {
  valid: boolean;
  user?: TelegramUser;
  authDate?: number;
  reason?: 'MISSING_INIT_DATA' | 'MISSING_HASH' | 'HASH_MISMATCH' | 'EXPIRED' | 'MALFORMED';
}

/**
 * Cryptographically validates Telegram Mini App (TMA) initData string using HMAC-SHA-256
 * according to official Telegram Bot API specification.
 *
 * @param initData The raw query string provided by window.Telegram.WebApp.initData
 * @param botToken The secret token of the Telegram bot (from process.env.TELEGRAM_BOT_TOKEN)
 * @param maxAgeSeconds Maximum permitted age in seconds (default: 86400 = 24 hours)
 */
export function verifyTelegramInitData(
  initData: string,
  botToken: string = process.env.TELEGRAM_BOT_TOKEN || '',
  maxAgeSeconds: number = 86400
): VerifyTelegramInitDataResult {
  if (!initData || typeof initData !== 'string') {
    return { valid: false, reason: 'MISSING_INIT_DATA' };
  }

  // If in development and no bot token is set, support mock/sandbox bypass if requested
  if (!botToken) {
    if (process.env.NODE_ENV !== 'production' && initData.includes('mock=true')) {
      return {
        valid: true,
        user: { id: 999999, first_name: 'Test Telegram User', username: 'test_tg_user' },
        authDate: Math.floor(Date.now() / 1000),
      };
    }
  }

  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');

    if (!hash) {
      return { valid: false, reason: 'MISSING_HASH' };
    }

    // Remove hash parameter
    params.delete('hash');

    // Sort parameters alphabetically
    const sortedKeys = Array.from(params.keys()).sort();
    const dataCheckString = sortedKeys.map((key) => `${key}=${params.get(key)}`).join('\n');

    // 1. secret_key = HMAC_SHA256("WebAppData", botToken)
    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(botToken || 'barakaup_default_dev_bot_token')
      .digest();

    // 2. calculated_hash = HMAC_SHA256(secret_key, dataCheckString)
    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');

    // Constant-time comparison
    const expectedBuffer = Buffer.from(calculatedHash, 'hex');
    const receivedBuffer = Buffer.from(hash, 'hex');

    if (expectedBuffer.length !== receivedBuffer.length) {
      return { valid: false, reason: 'HASH_MISMATCH' };
    }

    if (!crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
      return { valid: false, reason: 'HASH_MISMATCH' };
    }

    // Check expiration (auth_date)
    const authDateStr = params.get('auth_date');
    const authDate = authDateStr ? parseInt(authDateStr, 10) : 0;
    const nowSeconds = Math.floor(Date.now() / 1000);

    if (maxAgeSeconds > 0 && nowSeconds - authDate > maxAgeSeconds) {
      return { valid: false, reason: 'EXPIRED' };
    }

    // Parse user object
    let user: TelegramUser | undefined;
    const userJson = params.get('user');
    if (userJson) {
      try {
        user = JSON.parse(userJson);
      } catch (e) {
        logger.warn('Failed parsing user JSON from Telegram initData', { userJson, e });
      }
    }

    return {
      valid: true,
      user,
      authDate,
    };
  } catch (err) {
    logger.error('Error verifying Telegram initData', err);
    return { valid: false, reason: 'MALFORMED' };
  }
}

/**
 * Computes official Telegram Mini App hash signature for tests or client generation.
 */
export function createTelegramInitDataHash(
  data: Record<string, string>,
  botToken: string
): string {
  const sortedKeys = Object.keys(data).filter((k) => k !== 'hash').sort();
  const dataCheckString = sortedKeys.map((key) => `${key}=${data[key]}`).join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();

  return crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');
}

