import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { reserveStockTransaction } from '@/lib/inventory';
import { generatePickupCode, generatePinCode, generateQrToken } from '@/lib/pickup';
import { getPaymentProvider } from '@/lib/payments';
import { checkRateLimit, ORDERS_RATE_LIMIT, getClientIp, createRateLimitResponse } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

const createOrderSchema = z.object({
  items: z.array(
    z.object({
      listingId: z.string().min(1),
      quantity: z.number().int().min(1, 'Quantity must be at least 1'),
    })
  ).min(1, 'At least one item is required in the order'),
  paymentMethod: z.enum(['MOCK', 'CLICK', 'PAYME', 'UZUM', 'CASH']).default('MOCK'),
});

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`${user.userId}:${clientIp}`, ORDERS_RATE_LIMIT);
    if (!rateLimit.success) {
      logger.warn('Order creation rate limit exceeded', { userId: user.userId, ip: clientIp });
      return createRateLimitResponse(rateLimit);
    }

    const body = await request.json();
    const data = createOrderSchema.parse(body);

    // CASH Policy Pre-Validation
    if (data.paymentMethod === 'CASH') {
      const customerRecord = await prisma.user.findUnique({
        where: { id: user.userId },
        select: { noShowCount: true },
      });
      const settings = (await prisma.platformSettings.findUnique({
        where: { id: 'global' },
      })) || {
        maxNoShowAllowed: 2,
        maxUncollectedCash: 2,
        maxUncollectedAmount: 150000,
      };

      if ((customerRecord?.noShowCount || 0) >= settings.maxNoShowAllowed) {
        return NextResponse.json(
          {
            error:
              'Naqd pulda to‘lov cheklangan (qayta kelmaslik tufayli). Faqat onlayn to‘lov (Click/Payme) qabul qilinadi.',
          },
          { status: 400 }
        );
      }

      const activeCashOrders = await prisma.order.count({
        where: {
          customerId: user.userId,
          paymentMethod: 'CASH',
          status: { in: ['CONFIRMED', 'READY_FOR_PICKUP'] },
        },
      });

      if (activeCashOrders >= settings.maxUncollectedCash) {
        return NextResponse.json(
          {
            error:
              'Sizda faol naqd buyurtmalar soni limiti tugagan. Yangi buyurtma berishdan oldin amaldagisini qabul qiling.',
          },
          { status: 400 }
        );
      }
    }

    // Concurrency-safe atomic order creation transaction
    const orderResult = await prisma.$transaction(async (tx) => {
      // 1. Atomically validate and decrement inventory
      await reserveStockTransaction(tx, data.items);

      // 2. Fetch fresh listing records to calculate exact server prices
      const listingIds = data.items.map((i) => i.listingId);
      const listings = await tx.listing.findMany({
        where: { id: { in: listingIds } },
        include: { business: true },
      });

      if (listings.length === 0) {
        throw new Error('No valid listings found');
      }

      // Check all items belong to same business for single pickup location
      const businessId = listings[0].businessId;
      const mismatched = listings.find((l) => l.businessId !== businessId);
      if (mismatched) {
        throw new Error('All items in an order must be from the same merchant/location');
      }

      // 3. Compute totals strictly on server
      let totalOriginal = 0;
      let totalDiscounted = 0;
      const orderItemsData = [];

      // Fix: Proper overlapping pickup window calculation
      // Latest start time (all items must be prepared)
      let pickupStart = new Date(listings[0].pickupStart);
      // Earliest end time (none of the items must be expired)
      let pickupEnd = new Date(listings[0].pickupEnd);

      for (const item of data.items) {
        const listing = listings.find((l) => l.id === item.listingId)!;
        const itemTotalDiscounted = listing.discountedPrice * item.quantity;
        const itemTotalOriginal = listing.originalPrice * item.quantity;

        totalDiscounted += itemTotalDiscounted;
        totalOriginal += itemTotalOriginal;

        const itemStart = new Date(listing.pickupStart);
        const itemEnd = new Date(listing.pickupEnd);

        if (itemStart > pickupStart) pickupStart = itemStart;
        if (itemEnd < pickupEnd) pickupEnd = itemEnd;

        orderItemsData.push({
          listingId: listing.id,
          title: listing.title,
          quantity: item.quantity,
          pricePerUnit: listing.discountedPrice,
          totalPrice: itemTotalDiscounted,
        });
      }

      // If windows don't overlap, fallback to first item window with notice
      if (pickupStart >= pickupEnd) {
        pickupStart = new Date(listings[0].pickupStart);
        pickupEnd = new Date(listings[0].pickupEnd);
      }

      // 4. Generate unique pickup code, 4-digit PIN, and order number
      let pickupCode = generatePickupCode();
      let exists = await tx.order.findUnique({ where: { pickupCode } });
      while (exists) {
        pickupCode = generatePickupCode();
        exists = await tx.order.findUnique({ where: { pickupCode } });
      }

      const pinCode = generatePinCode();
      const orderCount = await tx.order.count();
      const orderNumber = `BUP-${new Date().getFullYear()}-${(orderCount + 1001).toString().padStart(4, '0')}`;
      
      const initialStatus = data.paymentMethod === 'CASH' ? 'CONFIRMED' : (data.paymentMethod === 'MOCK' ? 'PAID' : 'CREATED');
      const initialPaymentStatus = data.paymentMethod === 'MOCK' ? 'PAID' : 'PENDING';
      const heldUntil = new Date(Date.now() + 10 * 60 * 1000); // 10-minute reservation hold

      // 5. Fetch platform settings and compute platform commission
      const settings = (await tx.platformSettings.findUnique({
        where: { id: 'global' },
      })) || { commissionPercentage: 15 };
      const commissionPercentage = settings.commissionPercentage ?? 15;
      const platformCommission = Math.round(totalDiscounted * (commissionPercentage / 100));

      // 6. Create Order record
      let order = await tx.order.create({
        data: {
          orderNumber,
          customerId: user.userId,
          businessId,
          totalOriginal,
          totalDiscounted,
          platformCommission,
          status: initialStatus,
          paymentStatus: initialPaymentStatus,
          pickupCode,
          pinCode,
          heldUntil,
          pickupStart,
          pickupEnd,
          paymentMethod: data.paymentMethod,
          orderItems: {
            create: orderItemsData,
          },
        },
        include: {
          orderItems: true,
          business: true,
        },
      });

      // Sign QR token with cryptographic HMAC bound to order ID
      const qrToken = generateQrToken(order.id);
      order = await tx.order.update({
        where: { id: order.id },
        data: { qrToken },
        include: {
          orderItems: true,
          business: true,
        },
      });

      // 6. Initialize Payment Provider Transaction
      const provider = getPaymentProvider(data.paymentMethod);
      const paymentIntent = await provider.createPaymentIntent({
        orderId: order.id,
        orderNumber: order.orderNumber,
        amount: totalDiscounted,
        returnUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/orders/${order.id}`,
      });

      await tx.paymentTransaction.create({
        data: {
          orderId: order.id,
          provider: data.paymentMethod,
          providerTxId: paymentIntent.transactionId,
          amount: totalDiscounted,
          status: 'COMPLETED',
        },
      });

      // 7. Audit Log
      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'ORDER_CREATED',
          entityType: 'Order',
          entityId: order.id,
          details: JSON.stringify({
            orderNumber: order.orderNumber,
            pickupCode: order.pickupCode,
            totalDiscounted,
            itemsCount: data.items.length,
          }),
        },
      });

      return { order, paymentIntent };
    });

    return NextResponse.json({
      success: true,
      order: orderResult.order,
      paymentIntent: orderResult.paymentIntent,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || 'Validation error' }, { status: 400 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Order checkout failed' },
      { status: 400 }
    );
  }
}

export async function GET() {
  try {
    const user = await requireAuth();

    const orders = await prisma.order.findMany({
      where: {
        customerId: user.userId,
      },
      include: {
        business: {
          select: {
            id: true,
            businessName: true,
            category: true,
            city: true,
            district: true,
            address: true,
            phone: true,
          },
        },
        orderItems: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ orders });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch customer orders' },
      { status: 401 }
    );
  }
}
