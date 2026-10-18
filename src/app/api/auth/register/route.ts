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
  districtCode: z.number().optional(),
  mahallaId: z.string().optional(),
  mahallaName: z.string().optional(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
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

    // Validate seller launch zone via PostGIS if coordinates supplied
    let resolvedDistrictCode: number | null | undefined = data.districtCode;
    let resolvedMahallaId: string | null | undefined = data.mahallaId;
    let resolvedMahallaName: string | null | undefined = data.mahallaName;
    let resolvedDistrict: string | null | undefined = data.district;

    if (data.role === 'SELLER' && data.latitude && data.longitude) {
      try {
        const launchCheck = await prisma.$queryRaw<
          Array<{
            isLaunchZone: boolean;
            districtCode: number;
            districtName: string;
            mahallaId: string | null;
            mahallaName: string | null;
          }>
        >`
          SELECT 
            d."isLaunchZone", 
            d.code as "districtCode", 
            d.name as "districtName", 
            m.id as "mahallaId", 
            m.name as "mahallaName"
          FROM "District" d
          LEFT JOIN "Mahalla" m ON ST_Contains(m.geom, ST_SetSRID(ST_Point(${data.longitude}, ${data.latitude}), 4326))
          WHERE ST_Contains(d.geom, ST_SetSRID(ST_Point(${data.longitude}, ${data.latitude}), 4326))
          LIMIT 1;
        `;

        if (!launchCheck || launchCheck.length === 0 || !launchCheck[0].isLaunchZone) {
          return NextResponse.json(
            { error: 'Business location is outside of the active launch zone (Andijan pilot)' },
            { status: 400 }
          );
        }

        resolvedDistrictCode = launchCheck[0].districtCode;
        resolvedDistrict = launchCheck[0].districtName;
        if (launchCheck[0].mahallaId) {
          resolvedMahallaId = launchCheck[0].mahallaId;
          resolvedMahallaName = launchCheck[0].mahallaName;
        }
      } catch (geoErr) {
        logger.warn('Spatial check during registration fell back', { geoErr });
      }
    }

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
                  district: resolvedDistrict || 'Andijon shahri',
                  districtCode: resolvedDistrictCode || null,
                  mahallaId: resolvedMahallaId || null,
                  mahallaName: resolvedMahallaName || null,
                  address: data.address || 'Andijon, O‘zbekiston',
                  phone: data.phone || '+998900000000',
                  latitude: data.latitude || null,
                  longitude: data.longitude || null,
                  isVerified: true,
                },
              }
            : undefined,
      },
      include: {
        businessProfile: true,
      },
    });

    // Populate PostGIS location geometry if coordinates supplied
    if (user.businessProfile && data.latitude && data.longitude) {
      await prisma.$executeRaw`
        UPDATE "BusinessProfile" 
        SET location = ST_SetSRID(ST_Point(${data.longitude}, ${data.latitude}), 4326)
        WHERE id = ${user.businessProfile.id};
      `;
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
