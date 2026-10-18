import {
  PaymentIntentInput,
  PaymentIntentResult,
  PaymentProvider,
  PaymentVerificationResult,
  PaymentProviderType,
} from './types';
import { ClickPaymentProvider } from './click';
import { PaymePaymentProvider } from './payme';
import { UzumPaymentProvider } from './uzum';
import { CashPaymentProvider } from './cash';

export * from './types';
export * from './click';
export * from './payme';
export * from './uzum';
export * from './cash';

/**
 * Mock Payment Provider for local testing & development.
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

  async refundPayment(_transactionId: string, _amount: number): Promise<boolean> {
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
    case 'UZUM':
      return new UzumPaymentProvider();
    case 'CASH':
      return new CashPaymentProvider();
    case 'MOCK':
    default:
      return new MockPaymentProvider();
  }
}
