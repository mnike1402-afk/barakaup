import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    let user = null;
    try {
      user = await requireAuth();
    } catch {
      // Optional auth for demo inspection in development
    }

    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        business: true,
        orderItems: {
          include: {
            listing: true,
          },
        },
        paymentTransaction: true,
        review: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Role-based access check
    const isCustomerOwner = user && order.customerId === user.userId;
    const isSellerOwner = user && user.businessProfileId && order.businessId === user.businessProfileId;
    const isAdmin = user && user.role === 'ADMIN';
    const isDevDemo = process.env.NODE_ENV !== 'production' && order.orderNumber === 'BUP-2026-1001';

    if (!isCustomerOwner && !isSellerOwner && !isAdmin && !isDevDemo) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to view this order' },
        { status: 403 }
      );
    }

    return NextResponse.json({ order });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
