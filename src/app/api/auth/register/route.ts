import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, signToken, AUTH_COOKIE_NAME } from '@/lib/auth';
import { checkRateLimit, REGISTER_RATE_LIMIT, getClientIp, createRateLimitResponse } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().optional(),
  role: z.enum(['CUSTOMER', 'SELLER']).default('CUSTOMER'),
  // Business fields if registering as SELLER
  businessName: z.string().optional(),
  category: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  address: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(clientIp, REGISTER_RATE_LIMIT);
    if (!rateLimit.success) {
      logger.warn('Registration rate limit exceeded', { ip: clientIp });
      return createRateLimitResponse(rateLimit);
    }

    const body = await request.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(data.password);

    // Create user and business profile if seller
    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        name: data.name,
        phone: data.phone || null,
        role: data.role,
        passwordHash,
        businessProfile:
          data.role === 'SELLER'
            ? {
                create: {
                  businessName: data.businessName || `${data.name}'s Kitchen`,
                  category: data.category || 'Bakery',
                  city: data.city || 'Andijon viloyati',
                  district: data.district || 'Andijon shahri',
                  address: data.address || 'Andijon, O‘zbekiston',

                  phone: data.phone || '+998900000000',
                  isVerified: true,
                },
              }
            : undefined,
      },
      include: {
        businessProfile: true,
      },
    });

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

    logger.info('User registered successfully', {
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
      { error: err instanceof Error ? err.message : 'Registration failed' },
      { status: 500 }
    );
  }
}
