export type PaymentProviderType = 'MOCK' | 'CLICK' | 'PAYME' | 'UZUM' | 'CASH';

export interface PaymentIntentInput {
  orderId: string;
  orderNumber: string;
  amount: number; // in UZS
  returnUrl: string;
  customerPhone?: string;
}

export interface PaymentIntentResult {
  success: boolean;
  provider: PaymentProviderType;
  transactionId: string;
  checkoutUrl?: string;
  isMock: boolean;
  message: string;
}

export interface PaymentVerificationResult {
  verified: boolean;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  transactionId: string;
  amount: number;
  message: string;
}

export interface PaymentProvider {
  name: PaymentProviderType;
  status?: 'VERIFIED' | 'UNVERIFIED';
  createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
  verifyPayment(transactionId: string): Promise<PaymentVerificationResult>;
  refundPayment(transactionId: string, amount: number): Promise<boolean>;
}
