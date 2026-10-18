import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyPassword, signToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { checkRateLimit, AUTH_RATE_LIMIT, AUTH_ACCOUNT_RATE_LIMIT, getClientIp, createRateLimitResponse } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const ipRateLimit = checkRateLimit(clientIp, AUTH_RATE_LIMIT);
    if (!ipRateLimit.success) {
      logger.warn('Login rate limit exceeded by IP', { ip: clientIp });
      return createRateLimitResponse(ipRateLimit);
    }

    const body = await request.json();
    const data = loginSchema.parse(body);

    const accountRateLimit = checkRateLimit(data.email.toLowerCase(), AUTH_ACCOUNT_RATE_LIMIT);
    if (!accountRateLimit.success) {
      logger.warn('Login rate limit exceeded for account', { email: data.email, ip: clientIp });
      return createRateLimitResponse(accountRateLimit);
    }

    const user = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
      include: { businessProfile: true },
    });

    if (!user) {
      logger.warn('Failed login attempt: user not found', { email: data.email, ip: clientIp });
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as 'CUSTOMER' | 'SELLER' | 'ADMIN',
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        businessProfileId: user.businessProfile?.id,
        businessName: user.businessProfile?.businessName,
      },
    });

    logger.info('User logged in successfully', {
      userId: user.id,
      role: user.role,
      ip: clientIp,
    });

    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login failed' },
      { status: 500 }
    );
  }
}
