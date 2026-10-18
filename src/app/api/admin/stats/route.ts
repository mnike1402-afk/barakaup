import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

export async function GET() {
  try {
    await requireRole('ADMIN');

    const [
      totalOrders,
      orders,
      merchantsCount,
      customersCount,
      activeListingsCount,
      suspendedListingsCount,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.findMany({
        where: { status: { in: ['CONFIRMED', 'READY_FOR_PICKUP', 'COLLECTED'] } },
        include: { orderItems: true },
      }),
      prisma.businessProfile.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.listing.count({ where: { status: 'ACTIVE' } }),
      prisma.listing.count({ where: { status: 'SUSPENDED' } }),
    ]);

    const totalGMV = orders.reduce((sum, o) => sum + o.totalDiscounted, 0);
    const totalMealsRescued = orders.reduce(
      (sum, o) => sum + o.orderItems.reduce((acc, item) => acc + item.quantity, 0),
      0
    );

    return NextResponse.json({
      stats: {
        totalGMV,
        totalMealsRescued,
        totalOrders,
        merchantsCount,
        customersCount,
        activeListingsCount,
        suspendedListingsCount,
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unauthorized' },
      { status: 403 }
    );
  }
}
