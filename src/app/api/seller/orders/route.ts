import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const { businessId } = await requireSellerWithProfile();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const where: any = {
      businessId,
    };

    if (status && status !== 'ALL') {
      where.status = status;
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
          },
        },
        orderItems: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ orders });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch seller orders' },
      { status: 400 }
    );
  }
}
