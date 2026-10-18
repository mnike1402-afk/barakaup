import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { logger } from '@/lib/logger';

const updateListingSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().min(5).optional(),
  originalPrice: z.number().int().positive().optional(),
  discountPercentage: z.number().int().min(30).max(50).optional(),
  quantity: z.number().int().min(0).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SOLD_OUT', 'EXPIRED']).optional(),
  pickupStart: z.string().optional(),
  pickupEnd: z.string().optional(),
  imageUrl: z.string().url().optional(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { businessId, user } = await requireSellerWithProfile();
    const { id } = await params;

    const listing = await prisma.listing.findUnique({
      where: { id },
      include: { business: true },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // IDOR Protection
    if (listing.businessId !== businessId && user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: You do not own this listing' },
        { status: 403 }
      );
    }

    return NextResponse.json({ listing });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error fetching listing';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { businessId, user } = await requireSellerWithProfile();
    const { id } = await params;
    const body = await request.json();
    const data = updateListingSchema.parse(body);

    const listing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // IDOR Protection: Assert seller owns this business's listing
    if (listing.businessId !== businessId && user.role !== 'ADMIN') {
      logger.warn('IDOR attempt blocked on listing update', {
        attemptedListingId: id,
        attemptedBusinessId: listing.businessId,
        actualBusinessId: businessId,
        userId: user.userId,
      });
      return NextResponse.json(
        { error: 'Forbidden: You do not own this listing' },
        { status: 403 }
      );
    }

    // Compute new discountedPrice if prices changed
    const originalPrice = data.originalPrice ?? listing.originalPrice;
    const discountPercentage = data.discountPercentage ?? listing.discountPercentage;
    const discountedPrice = Math.round(originalPrice * (1 - discountPercentage / 100));

    const updated = await prisma.listing.update({
      where: { id },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.description && { description: data.description }),
        ...(data.originalPrice && { originalPrice: data.originalPrice }),
        ...(data.discountPercentage && { discountPercentage: data.discountPercentage }),
        discountedPrice,
        ...(data.quantity !== undefined && { quantity: data.quantity }),
        ...(data.status && { status: data.status }),
        ...(data.pickupStart && { pickupStart: new Date(data.pickupStart) }),
        ...(data.pickupEnd && { pickupEnd: new Date(data.pickupEnd) }),
        ...(data.imageUrl && { imageUrl: data.imageUrl }),
      },
    });

    return NextResponse.json({ success: true, listing: updated });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Failed to update listing';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { businessId, user } = await requireSellerWithProfile();
    const { id } = await params;

    const listing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // IDOR Protection
    if (listing.businessId !== businessId && user.role !== 'ADMIN') {
      logger.warn('IDOR attempt blocked on listing deletion', {
        attemptedListingId: id,
        userId: user.userId,
      });
      return NextResponse.json(
        { error: 'Forbidden: You do not own this listing' },
        { status: 403 }
      );
    }

    // Soft delete or status change
    await prisma.listing.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });

    return NextResponse.json({ success: true, message: 'Listing deactivated successfully' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete listing';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
