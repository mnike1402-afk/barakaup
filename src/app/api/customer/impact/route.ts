import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

/**
 * GET /api/customer/impact
 * Returns verified personal environmental and financial impact computed from real orders.
 */
export async function GET() {
  try {
    const user = await requireAuth();

    // Fetch customer's completed orders with listing items and approximate weights
    const orders = await prisma.order.findMany({
      where: {
        customerId: user.userId,
        status: { in: ['COLLECTED', 'COMPLETED'] },
      },
      include: {
        orderItems: {
          include: {
            listing: true,
          },
        },
      },
    });

    let totalSavedUZS = 0;
    let totalMealsRescued = 0;
    let totalRescuedGrams = 0;

    for (const order of orders) {
      totalSavedUZS += Math.max(0, order.totalOriginal - order.totalDiscounted);
      for (const item of order.orderItems) {
        totalMealsRescued += item.quantity;
        const itemWeight = item.listing?.weightGrams || 500;
        totalRescuedGrams += item.quantity * itemWeight;
      }
    }

    const totalRescuedKg = Math.round((totalRescuedGrams / 1000) * 10) / 10;
    // UNEP metric: ~2.5 kg CO2 equivalent prevented per 1 kg of food saved
    const co2SavedKg = Math.round(totalRescuedKg * 2.5 * 10) / 10;

    return NextResponse.json({
      success: true,
      impact: {
        completedOrdersCount: orders.length,
        totalMealsRescued,
        totalRescuedKg,
        totalSavedUZS,
        co2SavedKg,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to calculate impact';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
