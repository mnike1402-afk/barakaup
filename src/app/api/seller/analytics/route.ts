import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';

export async function GET() {
  try {
    const { businessId } = await requireSellerWithProfile();

    const [orders, listings, business, reviews] = await Promise.all([
      prisma.order.findMany({
        where: { businessId },
        include: { orderItems: { include: { listing: true } } },
      }),
      prisma.listing.findMany({
        where: { businessId },
      }),
      prisma.businessProfile.findUnique({
        where: { id: businessId },
      }),
      prisma.review.findMany({
        where: { businessId },
        select: { rating: true },
      }),
    ]);

    // Calculate revenue from collected and completed orders
    let totalRevenue = 0;
    let mealsRescued = 0;
    let rescuedGrams = 0;
    let pendingCount = 0;
    let readyCount = 0;
    let collectedCount = 0;
    let cancelledCount = 0;

    for (const order of orders) {
      if (order.status === 'COLLECTED' || order.status === 'COMPLETED' || order.status === 'CONFIRMED' || order.status === 'READY_FOR_PICKUP' || order.status === 'PAID') {
        totalRevenue += order.totalDiscounted;
      }
      if (order.status === 'COLLECTED' || order.status === 'COMPLETED') {
        collectedCount++;
        for (const item of order.orderItems) {
          mealsRescued += item.quantity;
          rescuedGrams += item.quantity * (item.listing?.weightGrams || 500);
        }
      } else if (order.status === 'PENDING' || order.status === 'CREATED') {
        pendingCount++;
      } else if (order.status === 'READY_FOR_PICKUP') {
        readyCount++;
      } else if (order.status === 'CANCELLED') {
        cancelledCount++;
      }
    }

    const avgRating =
      reviews.length > 0
        ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
        : 5.0;

    const activeListingsCount = listings.filter((l) => l.status === 'ACTIVE').length;
    const totalRemainingStock = listings
      .filter((l) => l.status === 'ACTIVE')
      .reduce((acc, l) => acc + l.quantity, 0);

    return NextResponse.json({
      businessName: business?.businessName,
      totalRevenue,
      mealsRescued,
      rescuedKg: Math.round((rescuedGrams / 1000) * 10) / 10,
      rating: avgRating,
      reviewsCount: reviews.length,
      ordersSummary: {
        total: orders.length,
        collected: collectedCount,
        pending: pendingCount,
        ready: readyCount,
        cancelled: cancelledCount,
      },
      inventorySummary: {
        activeListings: activeListingsCount,
        totalStock: totalRemainingStock,
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch analytics' },
      { status: 400 }
    );
  }
}
