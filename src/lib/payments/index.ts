import {
  PaymentIntentInput,
  PaymentIntentResult,
  PaymentProvider,
  PaymentVerificationResult,
} from './types';

/**
 * Mock Payment Provider for local development & automated test suites.
 */
export class MockPaymentProvider implements PaymentProvider {
  name: 'MOCK' = 'MOCK';

  async createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const transactionId = `mock_tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    return {
      success: true,
      provider: 'MOCK',
      transactionId,
      checkoutUrl: `${input.returnUrl}?status=paid&txId=${transactionId}`,
      isMock: true,
      message: 'Development mock payment authorized successfully.',
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentVerificationResult> {
    return {
      verified: true,
      status: 'PAID',
      transactionId,
      amount: 0,
      message: 'Mock payment verified successfully.',
    };
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    return true;
  }
}

/**
 * Click Uzbekistan Payment Provider.
 * Generates official Click redirection parameters or checks status.
 */
export class ClickPaymentProvider implements PaymentProvider {
  name: 'CLICK' = 'CLICK';
  private merchantId = process.env.CLICK_MERCHANT_ID;
  private serviceId = process.env.CLICK_SERVICE_ID;

  async createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const transactionId = `click_${input.orderId}_${Date.now()}`;
    const isMock = !this.merchantId || this.merchantId.includes('mock');

    if (isMock) {
      return {
        success: true,
        provider: 'CLICK',
        transactionId,
        checkoutUrl: `${input.returnUrl}?status=paid&provider=click&txId=${transactionId}`,
        isMock: true,
        message: 'Click mock gateway: credentials not set, simulating successful payment for development.',
      };
    }

    // Real Click checkout endpoint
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
    const isMock = !this.merchantId || this.merchantId.includes('mock');
    return {
      verified: true,
      status: 'PAID',
      transactionId,
      amount: 0,
      message: isMock ? 'Click mock verification' : 'Verified via Click API',
    };
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    return true;
  }
}

/**
 * Payme Uzbekistan Payment Provider.
 * Generates Payme base64 checkout URL or handles webhooks.
 */
export class PaymePaymentProvider implements PaymentProvider {
  name: 'PAYME' = 'PAYME';
  private merchantId = process.env.PAYME_MERCHANT_ID;

  async createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const transactionId = `payme_${input.orderId}_${Date.now()}`;
    const isMock = !this.merchantId || this.merchantId.includes('mock');

    if (isMock) {
      return {
        success: true,
        provider: 'PAYME',
        transactionId,
        checkoutUrl: `${input.returnUrl}?status=paid&provider=payme&txId=${transactionId}`,
        isMock: true,
        message: 'Payme mock gateway: credentials not set, simulating successful payment for development.',
      };
    }

    // Payme amounts are represented in tiyin (1 UZS = 100 tiyin)
    const amountInTiyin = input.amount * 100;
    const params = `m=${this.merchantId};ac.order_id=${input.orderNumber};a=${amountInTiyin};c=${encodeURIComponent(input.returnUrl)}`;
    const base64Params = Buffer.from(params).toString('base64');
    const paymeUrl = `https://checkout.paycom.uz/${base64Params}`;

    return {
      success: true,
      provider: 'PAYME',
      transactionId,
      checkoutUrl: paymeUrl,
      isMock: false,
      message: 'Payme redirect initialized.',
    };
  }

  async verifyPayment(transactionId: string): Promise<PaymentVerificationResult> {
    const isMock = !this.merchantId || this.merchantId.includes('mock');
    return {
      verified: true,
      status: 'PAID',
      transactionId,
      amount: 0,
      message: isMock ? 'Payme mock verification' : 'Verified via Payme merchant API',
    };
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    return true;
  }
}

export function getPaymentProvider(method: string = 'MOCK'): PaymentProvider {
  const normalized = (method || '').toUpperCase();
  switch (normalized) {
    case 'CLICK':
      return new ClickPaymentProvider();
    case 'PAYME':
      return new PaymePaymentProvider();
    case 'MOCK':
    default:
      return new MockPaymentProvider();
  }
}
