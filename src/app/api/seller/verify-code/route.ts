import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireSellerWithProfile } from '@/lib/auth';
import { normalizePickupCode, isValidPickupCode, verifyQrToken, verifyPinAttemptAtomic } from '@/lib/pickup';
import { canVerifyPickup } from '@/lib/order-state';

export async function POST(request: Request) {
  try {
    const { businessId, user } = await requireSellerWithProfile();
    const body = await request.json();

    const rawInput = body.code || body.pickupCode || body.qrToken || body.pinCode;
    let targetPickupCode = body.pickupCode;
    let targetQrToken = body.qrToken;
    let targetPinCode = body.pinCode;
    let targetOrderId = body.orderId;

    if (body.code && typeof body.code === 'string') {
      const trimmed = body.code.trim();
      if (trimmed.includes('.')) {
        targetQrToken = trimmed;
      } else if (/^\d{4}$/.test(trimmed)) {
        targetPinCode = trimmed;
      } else {
        targetPickupCode = trimmed;
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Resolve by QR Token if provided
      if (targetQrToken) {
        const parts = targetQrToken.split('.');
        if (parts.length === 3) {
          const resolvedOrderId = parts[0];
          const qrCheck = verifyQrToken(resolvedOrderId, targetQrToken);
          if (!qrCheck.valid) {
            throw new Error(`INVALID_QR: QR token verification failed (${qrCheck.reason})`);
          }
          targetOrderId = resolvedOrderId;
        }
      }

      // 2. Query target order
      let order;
      if (targetOrderId) {
        order = await tx.order.findUnique({
          where: { id: targetOrderId },
          include: {
            customer: { select: { id: true, name: true, phone: true } },
            orderItems: true,
          },
        });
      } else if (targetPickupCode) {
        const normalized = normalizePickupCode(targetPickupCode);
        order = await tx.order.findUnique({
          where: { pickupCode: normalized },
          include: {
            customer: { select: { id: true, name: true, phone: true } },
            orderItems: true,
          },
        });
      } else if (targetPinCode) {
        // Find today's uncollected order for this business matching the PIN
        order = await tx.order.findFirst({
          where: {
            businessId,
            pinCode: targetPinCode,
            status: { in: ['READY_FOR_PICKUP', 'PAID', 'CONFIRMED'] },
          },
          include: {
            customer: { select: { id: true, name: true, phone: true } },
            orderItems: true,
          },
        });
      }

      if (!order) {
        throw new Error('ORDER_NOT_FOUND: Buyurtma topilmadi yoki kod noto‘g‘ri');
      }

      // 3. Merchant ownership assertion
      if (order.businessId !== businessId && user.role !== 'ADMIN') {
        throw new Error('FORBIDDEN: Bu buyurtma boshqa muassasaga tegishli');
      }

      // 4. Verify PIN if provided or if order found by PIN
      if (targetPinCode) {
        const pinCheck = await verifyPinAttemptAtomic(tx, order.id, targetPinCode);
        if (!pinCheck.success) {
          throw new Error(`PIN xato! Qolgan urinishlar soni: ${pinCheck.remainingAttempts}`);
        }
      }

      // 5. State machine validation
      const stateCheck = canVerifyPickup(order.status);
      if (!stateCheck.canVerify) {
        throw new Error(stateCheck.reason || 'Buyurtma olib ketish holatida emas');
      }

      // 6. Complete Order
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'COMPLETED',
          collectedAt: new Date(),
        },
      });

      // 7. Audit log
      await tx.auditLog.create({
        data: {
          userId: user.userId,
          action: 'PICKUP_VERIFIED',
          entityType: 'Order',
          entityId: order.id,
          details: JSON.stringify({
            orderNumber: order.orderNumber,
            pickupCode: order.pickupCode,
            customerName: order.customer.name,
            totalDiscounted: order.totalDiscounted,
          }),
        },
      });

      return { order: updated };
    });

    return NextResponse.json({
      success: true,
      message: 'Buyurtma muvaffaqiyatli topshirildi va yakunlandi!',
      order: result.order,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Tekshirishda xatolik yuz berdi' },
      { status: 400 }
    );
  }
}
