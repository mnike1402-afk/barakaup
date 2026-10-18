import { prisma } from '../prisma';
import { logger } from '../logger';
import { PaymentIntentInput, PaymentIntentResult, PaymentProvider, PaymentVerificationResult } from './types';

export class CashPaymentProvider implements PaymentProvider {
  name = 'CASH' as const;

  async createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const transactionId = `cash_${input.orderId}_${Date.now()}`;
    return {
      success: true,
      provider: 'CASH',
      transactionId,
      checkoutUrl: input.returnUrl,
      isMock: false,
      message: 'Naqd pulda to‘lov qabul qilindi. Mahsulotni olib ketishda to‘lang.',
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentVerificationResult> {
    const tx = await prisma.paymentTransaction.findFirst({
      where: { providerTxId: transactionId },
      include: { order: true },
    });

    const isPaid = tx?.order?.status === 'COMPLETED' || tx?.order?.status === 'COLLECTED';

    return {
      verified: isPaid,
      status: isPaid ? 'PAID' : 'PENDING',
      transactionId,
      amount: tx?.amount || 0,
      message: isPaid ? 'Cash collected upon handover' : 'Pending cash handover',
    };
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    logger.info('Cash refund/cancellation recorded', { transactionId, amount });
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
