import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { logger } from '@/lib/logger';

const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Minimum rating is 1').max(5, 'Maximum rating is 5'),
  comment: z.string().max(500, 'Comment cannot exceed 500 characters').optional(),
});

/**
 * POST /api/orders/[id]/review
 * Allows customer to review an order after pickup is completed
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await request.json();
    const data = reviewSchema.parse(body);

    const order = await prisma.order.findUnique({
      where: { id },
      include: { review: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.customerId !== user.userId) {
      return NextResponse.json(
        { error: 'Forbidden: You can only review your own orders' },
        { status: 403 }
      );
    }

    if (order.status !== 'COLLECTED' && order.status !== 'COMPLETED') {
      return NextResponse.json(
        { error: 'Reviews can only be submitted after the order has been collected' },
        { status: 400 }
      );
    }

    if (order.review) {
      return NextResponse.json(
        { error: 'A review has already been submitted for this order' },
        { status: 400 }
      );
    }

    const review = await prisma.review.create({
      data: {
        orderId: order.id,
        customerId: user.userId,
        businessId: order.businessId,
        rating: data.rating,
        comment: data.comment || null,
      },
    });

    logger.info('Customer review submitted', {
      orderId: order.id,
      rating: data.rating,
      customerId: user.userId,
    });

    return NextResponse.json({
      success: true,
      message: 'Review submitted successfully. Thank you for your feedback!',
      review,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Failed to submit review';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
