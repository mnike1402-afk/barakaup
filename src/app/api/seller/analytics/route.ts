import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';

export async function GET() {
  try {
    const { businessId } = await requireSellerWithProfile();

    const [orders, listings, business] = await Promise.all([
      prisma.order.findMany({
        where: { businessId },
        include: { orderItems: true },
      }),
      prisma.listing.findMany({
        where: { businessId },
      }),
      prisma.businessProfile.findUnique({
        where: { id: businessId },
      }),
    ]);

    // Calculate revenue from collected and confirmed orders
    let totalRevenue = 0;
    let mealsRescued = 0;
    let pendingCount = 0;
    let readyCount = 0;
    let collectedCount = 0;
    let cancelledCount = 0;

    for (const order of orders) {
      if (order.status === 'COLLECTED' || order.status === 'CONFIRMED' || order.status === 'READY_FOR_PICKUP') {
        totalRevenue += order.totalDiscounted;
      }
      if (order.status === 'COLLECTED') {
        collectedCount++;
        for (const item of order.orderItems) {
          mealsRescued += item.quantity;
        }
      } else if (order.status === 'PENDING') {
        pendingCount++;
      } else if (order.status === 'READY_FOR_PICKUP') {
        readyCount++;
      } else if (order.status === 'CANCELLED') {
        cancelledCount++;
      }
    }

    const activeListingsCount = listings.filter((l) => l.status === 'ACTIVE').length;
    const totalRemainingStock = listings
      .filter((l) => l.status === 'ACTIVE')
      .reduce((acc, l) => acc + l.quantity, 0);

    return NextResponse.json({
      businessName: business?.businessName,
      totalRevenue,
      mealsRescued,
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
