import { NextRequest, NextResponse } from 'next/server';

interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Cleanup stale records every 5 minutes
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanupStaleRecords(now: number, maxWindowMs: number) {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  for (const [key, record] of rateLimitStore.entries()) {
    record.timestamps = record.timestamps.filter((ts) => now - ts < maxWindowMs);
    if (record.timestamps.length === 0) {
      rateLimitStore.delete(key);
    }
  }
}

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  identifierPrefix?: string;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetMs: number;
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const { windowMs, max, identifierPrefix = 'rl' } = options;
  const storageKey = `${identifierPrefix}:${key}`;

  cleanupStaleRecords(now, windowMs);

  let record = rateLimitStore.get(storageKey);
  if (!record) {
    record = { timestamps: [] };
    rateLimitStore.set(storageKey, record);
  }

  // Filter out timestamps older than current window
  record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  if (record.timestamps.length >= max) {
    const oldestTimestamp = record.timestamps[0];
    const resetMs = Math.max(0, windowMs - (now - oldestTimestamp));
    return {
      success: false,
      limit: max,
      remaining: 0,
      resetMs,
    };
  }

  record.timestamps.push(now);
  return {
    success: true,
    limit: max,
    remaining: max - record.timestamps.length,
    resetMs: windowMs,
  };
}

export function getClientIp(
  req: NextRequest | Request,
  trustProxy = process.env.TRUST_PROXY === 'true'
): string {
  const headers = req.headers;
  if (trustProxy) {
    const forwardedFor = headers.get('x-forwarded-for');
    if (forwardedFor) {
      return forwardedFor.split(',')[0].trim();
    }
  }
  const realIp = headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return '127.0.0.1';
}

export function createRateLimitResponse(result: RateLimitResult): NextResponse {
  const retryAfterSeconds = Math.ceil(result.resetMs / 1000);
  return NextResponse.json(
    {
      error: 'TOO_MANY_REQUESTS',
      message: `Too many requests. Please try again in ${retryAfterSeconds} seconds.`,
      retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSeconds),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
      },
    }
  );
}

// Preset rate limiters
export const AUTH_RATE_LIMIT: RateLimitOptions = {
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 attempts per minute per IP
  identifierPrefix: 'auth_login_ip',
};

export const AUTH_ACCOUNT_RATE_LIMIT: RateLimitOptions = {
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // 5 failed attempts per account per 5 minutes
  identifierPrefix: 'auth_login_account',
};

export const REGISTER_RATE_LIMIT: RateLimitOptions = {
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 3, // 3 registrations per 10 minutes per IP
  identifierPrefix: 'auth_register',
};

export const ORDERS_RATE_LIMIT: RateLimitOptions = {
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 orders per minute per user/IP
  identifierPrefix: 'orders_create',
};

export const VERIFY_PICKUP_RATE_LIMIT: RateLimitOptions = {
  windowMs: 60 * 1000, // 1 minute
  max: 15, // 15 attempts per minute
  identifierPrefix: 'verify_pickup',
};
