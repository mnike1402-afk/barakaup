import crypto from 'crypto';
import { prisma } from '../prisma';
import { logger } from '../logger';
import { PaymentIntentInput, PaymentIntentResult, PaymentProvider, PaymentVerificationResult } from './types';

/**
 * Uzum Pay Payment Adapter
 * Status: UNVERIFIED (Public specification requires merchant agreement & partner portal access).
 * Sandbox/Mock is active for development and demo mode.
 * Portal: https://business.uzum.uz / https://pay.uzum.uz
 * Checklist: See docs/PAYMENTS-CHECKLIST.md
 */
export const UZUM_ADAPTER_STATUS = 'UNVERIFIED' as const;
export const UZUM_DOCS_URL = 'https://business.uzum.uz';

export class UzumPaymentProvider implements PaymentProvider {
  name = 'UZUM' as const;
  status = UZUM_ADAPTER_STATUS;
  private merchantId = process.env.UZUM_MERCHANT_ID;
  private secretKey = process.env.UZUM_SECRET_KEY;

  async createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const transactionId = `uzum_${input.orderId}_${Date.now()}`;
    const isMock = !this.merchantId || this.merchantId.includes('mock') || process.env.NODE_ENV !== 'production';

    if (isMock) {
      return {
        success: true,
        provider: 'UZUM',
        transactionId,
        checkoutUrl: `${input.returnUrl}?status=paid&provider=uzum&txId=${transactionId}`,
        isMock: true,
        message: 'Uzum Pay sandbox/mock gateway active for development.',
      };
    }

    const checkoutUrl = `https://pay.uzum.uz/pay?merchant_id=${this.merchantId}&order_id=${input.orderNumber}&amount=${input.amount}&callback_url=${encodeURIComponent(input.returnUrl)}`;

    return {
      success: true,
      provider: 'UZUM',
      transactionId,
      checkoutUrl,
      isMock: false,
      message: 'Uzum redirect initialized.',
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentVerificationResult> {
    const tx = await prisma.paymentTransaction.findFirst({
      where: { providerTxId: transactionId, provider: 'UZUM' },
    });

    if (!tx) {
      return {
        verified: false,
        status: 'FAILED',
        transactionId,
        amount: 0,
        message: 'Transaction not found',
      };
    }

    return {
      verified: tx.status === 'COMPLETED',
      status: tx.status as any,
      transactionId,
      amount: tx.amount,
      message: 'Verified via Uzum records',
    };
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    logger.info('Uzum refund initiated', { transactionId, amount });
    const tx = await prisma.paymentTransaction.findFirst({
      where: { providerTxId: transactionId },
    });
    if (tx) {
      await prisma.paymentTransaction.update({
        where: { id: tx.id },
        data: { status: 'REFUNDED' },
      });
    }
    return true;
  }
}

/**
 * Handles Uzum Pay Webhook with HMAC-SHA256 signature verification.
 */
export async function handleUzumWebhook(
  rawBody: string,
  signatureHeader: string | null
): Promise<{ status: number; body: any }> {
  const secret = process.env.UZUM_SECRET_KEY || 'uzum_secret_key_mock_dev';

  let data: any;
  try {
    data = JSON.parse(rawBody);
  } catch {
    return { status: 400, body: { error: 'Invalid JSON payload' } };
  }

  // Verify HMAC-SHA256 signature
  const expectedSig = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const isSigValid = signatureHeader === expectedSig;

  if (!isSigValid) {
    return { status: 403, body: { error: 'Invalid HMAC signature' } };
  }

  const { orderId, transactionId, status, amount } = data;

  const order = await prisma.order.findFirst({
    where: {
      OR: [{ orderNumber: orderId }, { id: orderId }],
    },
  });

  if (!order) {
    return { status: 404, body: { error: 'Order not found' } };
  }

  if (status === 'SUCCESS' || status === 'COMPLETED') {
    await prisma.$transaction([
      prisma.paymentTransaction.upsert({
        where: { orderId: order.id },
        create: {
          orderId: order.id,
          provider: 'UZUM',
          providerTxId: String(transactionId),
          amount: Number(amount || order.totalDiscounted),
          status: 'COMPLETED',
        },
        update: {
          status: 'COMPLETED',
        },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: {
          status: 'PAID',
          paymentStatus: 'PAID',
        },
      }),
    ]);

    return { status: 200, body: { success: true, message: 'Payment processed successfully' } };
  }

  if (status === 'FAILED' || status === 'CANCELLED') {
    await prisma.paymentTransaction.updateMany({
      where: { orderId: order.id },
      data: { status: 'FAILED' },
    });
    return { status: 200, body: { success: true, message: 'Payment failure recorded' } };
  }

  return { status: 200, body: { received: true } };
}
