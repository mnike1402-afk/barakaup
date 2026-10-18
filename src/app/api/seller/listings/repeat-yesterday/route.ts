import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { logger } from '@/lib/logger';

/**
 * POST /api/seller/listings/repeat-yesterday
 * Duplicates the seller's most recent listing in 1 tap, automatically setting
 * the pickup window to today's matching hours and activating inventory.
 */
export async function POST(_request: Request) {
  try {
    const { businessId, user } = await requireSellerWithProfile();

    // 1. Fetch the seller's most recent listing
    const previous = await prisma.listing.findFirst({
      where: { businessId },
      orderBy: { createdAt: 'desc' },
    });

    if (!previous) {
      return NextResponse.json(
        { error: 'No previous listing found to repeat. Please create your first listing.' },
        { status: 404 }
      );
    }

    // 2. Compute today's pickup start and end maintaining the same hour/minute duration
    const prevStart = new Date(previous.pickupStart);
    const prevEnd = new Date(previous.pickupEnd);

    const now = new Date();
    const newStart = new Date(now);
    newStart.setHours(prevStart.getHours(), prevStart.getMinutes(), 0, 0);

    const newEnd = new Date(now);
    newEnd.setHours(prevEnd.getHours(), prevEnd.getMinutes(), 0, 0);

    // If newEnd is earlier than or equal to newStart, push newEnd to next day
    if (newEnd <= newStart) {
      newEnd.setDate(newEnd.getDate() + 1);
    }

    // If newEnd is already in the past today, schedule for tomorrow
    if (newEnd < now) {
      newStart.setDate(newStart.getDate() + 1);
      newEnd.setDate(newEnd.getDate() + 1);
    }

    // 3. Clone listing with status ACTIVE
    const newListing = await prisma.listing.create({
      data: {
        businessId,
        title: previous.title,
        description: previous.description,
        listingType: previous.listingType,
        category: previous.category,
        originalPrice: previous.originalPrice,
        discountPercentage: previous.discountPercentage,
        discountedPrice: previous.discountedPrice,
        quantity: previous.quantity,
        weightGrams: previous.weightGrams,
        pickupStart: newStart,
        pickupEnd: newEnd,
        expiryDate: newEnd,
        allergens: previous.allergens,
        dietaryTags: previous.dietaryTags,
        imageUrl: previous.imageUrl,
        status: 'ACTIVE',
      },
    });

    logger.info('Repeated yesterday listing in 1 tap', {
      originalId: previous.id,
      newId: newListing.id,
      businessId,
      userId: user.userId,
    });

    return NextResponse.json({
      success: true,
      message: 'Listing successfully repeated for today!',
      listing: newListing,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to repeat listing';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
