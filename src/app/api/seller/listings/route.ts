import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { calculateDiscountedPrice } from '@/lib/pricing';
import { logger } from '@/lib/logger';

const createListingSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  listingType: z.enum(['STANDARD', 'SURPRISE_BOX']).default('STANDARD'),
  category: z.string().min(2),
  originalPrice: z.number().int().positive('Original price must be positive'),
  discountPercentage: z.number().int().min(30).max(50),
  quantity: z.number().int().positive('Quantity must be at least 1'),
  weightGrams: z.number().int().positive().optional().default(500),
  pickupStart: z.string(),
  pickupEnd: z.string(),
  allergens: z.string().optional(),
  dietaryTags: z.string().optional(),
  imageUrl: z.string().url().optional(),
});

/**
 * GET /api/seller/listings
 * Returns ALL listings for the authenticated seller (ACTIVE, SOLD_OUT, EXPIRED, INACTIVE, SUSPENDED)
 */
export async function GET(request: Request) {
  try {
    const { businessId } = await requireSellerWithProfile();
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status');

    const where: any = { businessId };
    if (statusFilter && statusFilter !== 'ALL') {
      where.status = statusFilter;
    }

    const listings = await prisma.listing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { orderItems: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      count: listings.length,
      listings,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch seller listings';
    const status = message.includes('BUSINESS_PROFILE_REQUIRED') ? 403 : 401;
    return NextResponse.json({ error: message }, { status });
  }
}

/**
 * POST /api/seller/listings
 * Creates a new surplus listing for the authenticated seller
 */
export async function POST(request: Request) {
  try {
    const { businessId, user } = await requireSellerWithProfile();
    const body = await request.json();
    const data = createListingSchema.parse(body);

    const start = new Date(data.pickupStart);
    const end = new Date(data.pickupEnd);

    if (end <= start) {
      return NextResponse.json(
        { error: 'Pickup end time must be strictly after pickup start time' },
        { status: 400 }
      );
    }

    const discountedPrice = calculateDiscountedPrice(data.originalPrice, data.discountPercentage);

    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: data.title,
        description: data.description,
        listingType: data.listingType,
        category: data.category,
        originalPrice: data.originalPrice,
        discountPercentage: data.discountPercentage,
        discountedPrice,
        quantity: data.quantity,
        weightGrams: data.weightGrams,
        pickupStart: start,
        pickupEnd: end,
        expiryDate: end,
        allergens: data.allergens || null,
        dietaryTags: data.dietaryTags || null,
        imageUrl: data.imageUrl || null,
        status: 'ACTIVE',
      },
    });

    logger.info('Seller listing created', {
      listingId: listing.id,
      businessId,
      userId: user.userId,
    });

    return NextResponse.json({
      success: true,
      listing,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Failed to create listing';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
