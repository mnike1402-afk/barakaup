import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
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
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Role-based access check
    const isCustomerOwner = order.customerId === user.userId;
    const isSellerOwner = user.businessProfileId && order.businessId === user.businessProfileId;
    const isAdmin = user.role === 'ADMIN';

    if (!isCustomerOwner && !isSellerOwner && !isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to view this order' },
        { status: 403 }
      );
    }

    return NextResponse.json({ order });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unauthorized' },
      { status: 401 }
    );
  }
}
