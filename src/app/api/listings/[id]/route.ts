import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { calculateDiscountedPrice } from '@/lib/pricing';

const updateListingSchema = z.object({
  title: z.string().min(3).optional(),
  description: z.string().min(10).optional(),
  originalPrice: z.number().int().min(1000).optional(),
  discountPercentage: z.number().int().min(30).max(50).optional(),
  quantity: z.number().int().min(0).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SOLD_OUT', 'SUSPENDED']).optional(),
  allergens: z.string().optional(),
  dietaryTags: z.string().optional(),
  imageUrl: z.string().optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        business: true,
      },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // Lazy expiration on read: if pickup window has ended, mark EXPIRED
    if (listing.status === 'ACTIVE' && new Date(listing.pickupEnd) < new Date()) {
      await prisma.listing.update({
        where: { id: listing.id },
        data: { status: 'EXPIRED' },
      });
      listing.status = 'EXPIRED';
    }

    // Also get other active deals from this business
    const otherDeals = await prisma.listing.findMany({
      where: {
        businessId: listing.businessId,
        id: { not: listing.id },
        status: 'ACTIVE',
        pickupEnd: { gt: new Date() },
      },
      take: 3,
    });

    return NextResponse.json({ listing, otherDeals });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch listing' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, businessId } = await requireSellerWithProfile();
    const body = await request.json();
    const data = updateListingSchema.parse(body);

    const existing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    if (existing.businessId !== businessId && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: You do not own this listing' }, { status: 403 });
    }

    const updateData: any = { ...data };

    // If either price or discount percentage changed, recalculate
    const originalPrice = data.originalPrice ?? existing.originalPrice;
    const discountPercentage = data.discountPercentage ?? existing.discountPercentage;
    if (data.originalPrice !== undefined || data.discountPercentage !== undefined) {
      updateData.discountedPrice = calculateDiscountedPrice(originalPrice, discountPercentage);
    }

    // Auto status change if quantity updated
    if (data.quantity !== undefined) {
      if (data.quantity === 0) {
        updateData.status = 'SOLD_OUT';
      } else if (existing.status === 'SOLD_OUT' && data.quantity > 0) {
        updateData.status = 'ACTIVE';
      }
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, listing: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update listing' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { user, businessId } = await requireSellerWithProfile();

    const existing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    if (existing.businessId !== businessId && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Soft deactivate
    const deactivated = await prisma.listing.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });

    return NextResponse.json({ success: true, listing: deactivated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to delete listing' },
      { status: 400 }
    );
  }
}
