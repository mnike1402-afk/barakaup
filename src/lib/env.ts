import { z } from 'zod';
import fs from 'fs';
import path from 'path';

// Automatically load .env for tests and standalone scripts if not already in process.env
if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx !== -1) {
          const key = trimmed.slice(0, eqIdx).trim();
          let val = trimmed.slice(eqIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          if (key && !process.env[key]) {
            process.env[key] = val;
          }
        }
      }
    }
  } catch {}
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long for security'),
  CLICK_MERCHANT_ID: z.string().optional(),
  CLICK_SERVICE_ID: z.string().optional(),
  CLICK_SECRET_KEY: z.string().optional(),
  PAYME_MERCHANT_ID: z.string().optional(),
  PAYME_SECRET_KEY: z.string().optional(),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  MAP_STYLE_URL: z.string().default('https://tiles.openfreemap.org/styles/bright'),
  QR_HMAC_SECRET: z.string().min(32, 'QR_HMAC_SECRET must be at least 32 characters').optional(),
  CRON_SECRET: z.string().optional(),
  TRUST_PROXY: z.enum(['true', 'false']).default('false'),
  // Infrastructure drivers (Vercel & VPS)
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  REDIS_URL: z.string().optional(),
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  STORAGE_DRIVER: z.enum(['local', 'vercel-blob', 's3']).default('local'),
  DEMO_MODE: z.string().optional(),
  VERCEL: z.string().optional(),
  VERCEL_ENV: z.string().optional(),
});

const defaultInsecureSecrets = [
  'barakaup-super-secret-jwt-key-2026-uzbekistan',
  'barakaup-production-ultra-secure-jwt-token-2026-tashkent',
  'secret',
  'changeme',
];

export function getValidatedEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const errorDetails = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Environment validation failed:\n${errorDetails}`);
  }

  // Prevent known default insecure secrets in production
  if (
    parsed.data.NODE_ENV === 'production' &&
    defaultInsecureSecrets.includes(parsed.data.JWT_SECRET)
  ) {
    throw new Error(
      'FATAL: Insecure default JWT_SECRET detected in production environment! Set a strong random secret (min 32 chars).'
    );
  }

  // Rate limiting driver check: Redis is required for production (cannot start without it)
  // Allowed to fallback to memory only for demo/preview mode (DEMO_MODE=true or VERCEL_ENV=preview)
  const isRedisConfigured = Boolean(
    (parsed.data.UPSTASH_REDIS_REST_URL && parsed.data.UPSTASH_REDIS_REST_TOKEN) ||
      parsed.data.REDIS_URL
  );
  const isDemoOrPreview =
    parsed.data.DEMO_MODE === 'true' ||
    parsed.data.VERCEL_ENV === 'preview' ||
    parsed.data.NODE_ENV !== 'production';

  if (parsed.data.NODE_ENV === 'production' && !isRedisConfigured && !isDemoOrPreview) {
    throw new Error(
      'FATAL: Redis (Upstash) is required for rate limiting in production to prevent distributed abuse across serverless instances. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or set DEMO_MODE=true for staging/demo.'
    );
  }

  return parsed.data;
}

export const env = getValidatedEnv();
