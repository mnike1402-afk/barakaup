import { describe, it, expect } from 'vitest';
import { maskEmail, maskPhone, sanitizeValue } from './logger';
import { checkRateLimit } from './rate-limit';
import { getValidatedEnv } from './env';

describe('Security & Environment Validation', () => {
  it('validates environment schema successfully', () => {
    const env = getValidatedEnv();
    expect(env.DATABASE_URL).toBeDefined();
    expect(env.JWT_SECRET.length).toBeGreaterThanOrEqual(32);
  });

  it('rejects insecure default secrets in production mode', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.JWT_SECRET;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      process.env.JWT_SECRET = 'barakaup-super-secret-jwt-key-2026-uzbekistan';
      expect(() => getValidatedEnv()).toThrow(/Insecure default JWT_SECRET/);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      process.env.JWT_SECRET = prevSecret;
    }
  });
});

describe('PII Sanitizer & Logger', () => {
  it('masks email addresses accurately', () => {
    expect(maskEmail('customer@barakaup.uz')).toBe('c***r@barakaup.uz');
    expect(maskEmail('al@test.com')).toBe('*@test.com');
  });

  it('masks Uzbek phone numbers correctly', () => {
    expect(maskPhone('+998901234567')).toBe('+998***67');
  });

  it('redacts sensitive keys in nested objects', () => {
    const input = {
      password: 'superSecretPassword!',
      token: 'jwt.token.here',
      user: {
        email: 'seller@safia.uz',
        phone: '+998971112233',
        secret: 'apiKey123',
      },
    };
    const sanitized = sanitizeValue('root', input) as any;
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.token).toBe('[REDACTED]');
    expect(sanitized.user.secret).toBe('[REDACTED]');
    expect(sanitized.user.email).toBe('s***r@safia.uz');
    expect(sanitized.user.phone).toBe('+998***33');
  });
});

describe('Rate Limiter', () => {
  it('allows requests within limit and blocks when exceeded', () => {
    const testKey = `test_ip_${Date.now()}_${Math.random()}`;
    const options = { windowMs: 1000, max: 3, identifierPrefix: 'test' };

    // 1st request -> OK
    const res1 = checkRateLimit(testKey, options);
    expect(res1.success).toBe(true);
    expect(res1.remaining).toBe(2);

    // 2nd request -> OK
    const res2 = checkRateLimit(testKey, options);
    expect(res2.success).toBe(true);
    expect(res2.remaining).toBe(1);

    // 3rd request -> OK
    const res3 = checkRateLimit(testKey, options);
    expect(res3.success).toBe(true);
    expect(res3.remaining).toBe(0);

    // 4th request -> Blocked
    const res4 = checkRateLimit(testKey, options);
    expect(res4.success).toBe(false);
    expect(res4.remaining).toBe(0);
    expect(res4.resetMs).toBeGreaterThan(0);
  });
});
