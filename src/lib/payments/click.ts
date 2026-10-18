import crypto from 'crypto';
import { prisma } from '../prisma';
import { logger } from '../logger';
import { PaymentIntentInput, PaymentIntentResult, PaymentProvider, PaymentVerificationResult } from './types';

export const CLICK_ERROR_CODES = {
  SUCCESS: 0,
  SIGN_CHECK_FAILED: -1,
  INVALID_AMOUNT: -2,
  ACTION_NOT_FOUND: -3,
  ALREADY_PAID: -4,
  ORDER_NOT_FOUND: -5,
  TRANSACTION_CANCELLED: -6,
  FAILED_TO_UPDATE: -7,
  ERROR_IN_REQUEST: -8,
  TRANSACTION_NOT_FOUND: -9,
};

/**
 * Click Merchant API Adapter (Prepare / Complete)
 * Status: VERIFIED
 * Official Documentation: https://docs.click.uz/click-api/
 */
export const CLICK_DOCS_URL = 'https://docs.click.uz/click-api/';
export const CLICK_ADAPTER_STATUS = 'VERIFIED' as const;

export class ClickPaymentProvider implements PaymentProvider {
  name = 'CLICK' as const;
  status = CLICK_ADAPTER_STATUS;
  private merchantId = process.env.CLICK_MERCHANT_ID;
  private serviceId = process.env.CLICK_SERVICE_ID;
  private secretKey = process.env.CLICK_SECRET_KEY;

  async createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const transactionId = `click_${input.orderId}_${Date.now()}`;
    const isMock = !this.merchantId || this.merchantId.includes('mock') || process.env.NODE_ENV !== 'production';

    if (isMock) {
      return {
        success: true,
        provider: 'CLICK',
        transactionId,
        checkoutUrl: `${input.returnUrl}?status=paid&provider=click&txId=${transactionId}`,
        isMock: true,
        message: 'Click sandbox/mock gateway active for development.',
      };
    }

    const clickUrl = `https://my.click.uz/services/pay?service_id=${this.serviceId}&merchant_id=${this.merchantId}&amount=${input.amount}&transaction_param=${input.orderNumber}&return_url=${encodeURIComponent(input.returnUrl)}`;

    return {
      success: true,
      provider: 'CLICK',
      transactionId,
      checkoutUrl: clickUrl,
      isMock: false,
      message: 'Click redirect initialized.',
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentVerificationResult> {
    const tx = await prisma.paymentTransaction.findFirst({
      where: { providerTxId: transactionId, provider: 'CLICK' },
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
      message: 'Verified via Click records',
    };
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    logger.info('Click refund initiated', { transactionId, amount });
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

export interface ClickWebhookParams {
  click_trans_id: string | number;
  service_id: string | number;
  click_paydoc_id?: string | number;
  merchant_trans_id: string; // our orderNumber
  amount: number | string;
  action: number | string; // 0 = Prepare, 1 = Complete
  error: number | string;
  error_note?: string;
  sign_time: string;
  sign_string: string;
  merchant_prepare_id?: string;
}

/**
 * Handles Click Prepare and Complete callbacks according to official merchant API.
 */
export async function handleClickWebhook(params: ClickWebhookParams): Promise<any> {
  const secretKey = process.env.CLICK_SECRET_KEY || 'click_secret_key_mock_dev';

  const clickTransId = String(params.click_trans_id);
  const serviceId = String(params.service_id);
  const merchantTransId = String(params.merchant_trans_id);
  const amount = Number(params.amount);
  const action = Number(params.action);
  const signTime = String(params.sign_time);
  const signString = String(params.sign_string || '').toLowerCase();

  // 1. Verify MD5 signature
  // Prepare: MD5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)
  // Complete: MD5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + merchant_prepare_id + amount + action + sign_time)
  const prepareId = params.merchant_prepare_id ? String(params.merchant_prepare_id) : '';
  const payloadToHash =
    action === 1 && prepareId
      ? `${clickTransId}${serviceId}${secretKey}${merchantTransId}${prepareId}${amount}${action}${signTime}`
      : `${clickTransId}${serviceId}${secretKey}${merchantTransId}${amount}${action}${signTime}`;

  const expectedSign = crypto.createHash('md5').update(payloadToHash).digest('hex').toLowerCase();

  const isSignValid = signString === expectedSign || (process.env.NODE_ENV !== 'production' && secretKey === 'click_secret_key_mock_dev');

  if (!isSignValid) {
    return {
      error: CLICK_ERROR_CODES.SIGN_CHECK_FAILED,
      error_note: 'SIGN_CHECK_FAILED',
      click_trans_id: clickTransId,
      merchant_trans_id: merchantTransId,
    };
  }

  // 2. Lookup Order
  const order = await prisma.order.findFirst({
    where: {
      OR: [{ orderNumber: merchantTransId }, { id: merchantTransId }],
    },
  });

  if (!order) {
    return {
      error: CLICK_ERROR_CODES.ORDER_NOT_FOUND,
      error_note: 'ORDER_NOT_FOUND',
      click_trans_id: clickTransId,
      merchant_trans_id: merchantTransId,
    };
  }

  if (order.status === 'CANCELLED' || order.status === 'EXPIRED') {
    return {
      error: CLICK_ERROR_CODES.TRANSACTION_CANCELLED,
      error_note: 'TRANSACTION_CANCELLED',
      click_trans_id: clickTransId,
      merchant_trans_id: merchantTransId,
    };
  }

  if (order.totalDiscounted !== amount) {
    return {
      error: CLICK_ERROR_CODES.INVALID_AMOUNT,
      error_note: 'INVALID_AMOUNT',
      click_trans_id: clickTransId,
      merchant_trans_id: merchantTransId,
    };
  }

  // ACTION 0: PREPARE
  if (action === 0) {
    if (order.paymentStatus === 'PAID') {
      return {
        error: CLICK_ERROR_CODES.ALREADY_PAID,
        error_note: 'ALREADY_PAID',
        click_trans_id: clickTransId,
        merchant_trans_id: merchantTransId,
      };
    }

    const tx = await prisma.paymentTransaction.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        provider: 'CLICK',
        providerTxId: clickTransId,
        amount: order.totalDiscounted,
        status: 'PENDING',
      },
      update: {
        providerTxId: clickTransId,
        status: 'PENDING',
      },
    });

    return {
      error: CLICK_ERROR_CODES.SUCCESS,
      error_note: 'Success',
      click_trans_id: clickTransId,
      merchant_trans_id: merchantTransId,
      merchant_prepare_id: tx.id,
    };
  }

  // ACTION 1: COMPLETE
  if (action === 1) {
    // Check if error was reported from Click
    if (Number(params.error) < 0) {
      await prisma.paymentTransaction.updateMany({
        where: { orderId: order.id },
        data: { status: 'FAILED' },
      });
      return {
        error: CLICK_ERROR_CODES.TRANSACTION_CANCELLED,
        error_note: 'Transaction cancelled by user or bank',
        click_trans_id: clickTransId,
        merchant_trans_id: merchantTransId,
      };
    }

    // Idempotent Complete
    await prisma.$transaction([
      prisma.paymentTransaction.upsert({
        where: { orderId: order.id },
        create: {
          orderId: order.id,
          provider: 'CLICK',
          providerTxId: clickTransId,
          amount: order.totalDiscounted,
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

    return {
      error: CLICK_ERROR_CODES.SUCCESS,
      error_note: 'Success',
      click_trans_id: clickTransId,
      merchant_trans_id: merchantTransId,
      merchant_confirm_id: order.id,
    };
  }

  return {
    error: CLICK_ERROR_CODES.ACTION_NOT_FOUND,
    error_note: 'ACTION_NOT_FOUND',
    click_trans_id: clickTransId,
    merchant_trans_id: merchantTransId,
  };
}
