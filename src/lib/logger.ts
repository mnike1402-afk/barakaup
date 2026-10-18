/**
 * Structured logger with automatic PII sanitization.
 * Strips or masks passwords, tokens, full emails, and phone numbers before logging.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'jwt',
  'secret',
  'cardnumber',
  'cvv',
  'refreshtoken',
  'authorization',
  'cookie',
]);

export function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return email;
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `*@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export function maskPhone(phone: string): string {
  if (!phone) return phone;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return '***';
  return `+${digits.slice(0, 3)}***${digits.slice(-2)}`;
}

export function sanitizeValue(key: string, value: unknown): unknown {
  const lowerKey = key.toLowerCase();

  if (SENSITIVE_KEYS.has(lowerKey)) {
    return '[REDACTED]';
  }

  if (typeof value === 'string') {
    if (lowerKey.includes('email') || (value.includes('@') && value.includes('.'))) {
      return maskEmail(value);
    }
    if (lowerKey.includes('phone') || /^\+?998\d{9}$/.test(value)) {
      return maskPhone(value);
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(key, item));
  }

  if (value !== null && typeof value === 'object') {
    const sanitizedObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      sanitizedObj[k] = sanitizeValue(k, v);
    }
    return sanitizedObj;
  }

  return value;
}

function formatLogMessage(
  level: LogLevel,
  message: string,
  context?: Record<string, unknown>
): string {
  const timestamp = new Date().toISOString();
  const sanitizedContext = context ? sanitizeValue('root', context) : undefined;
  return JSON.stringify({
    timestamp,
    level: level.toUpperCase(),
    message,
    ...(sanitizedContext ? { context: sanitizedContext } : {}),
  });
}

export const logger = {
  debug(message: string, context?: Record<string, unknown>) {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(formatLogMessage('debug', message, context));
    }
  },
  info(message: string, context?: Record<string, unknown>) {
    console.info(formatLogMessage('info', message, context));
  },
  warn(message: string, context?: Record<string, unknown>) {
    console.warn(formatLogMessage('warn', message, context));
  },
  error(message: string, error?: unknown, context?: Record<string, unknown>) {
    const errorDetails =
      error instanceof Error
        ? { errorName: error.name, errorMessage: error.message, stack: error.stack }
        : { error };
    console.error(
      formatLogMessage('error', message, {
        ...errorDetails,
        ...context,
      })
    );
  },
};
