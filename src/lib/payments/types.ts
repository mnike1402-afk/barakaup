export interface PaymentIntentInput {
  orderId: string;
  orderNumber: string;
  amount: number; // in UZS
  returnUrl: string;
  customerPhone?: string;
}

export interface PaymentIntentResult {
  success: boolean;
  provider: 'MOCK' | 'CLICK' | 'PAYME';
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
  name: 'MOCK' | 'CLICK' | 'PAYME';
  createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
  verifyPayment(transactionId: string): Promise<PaymentVerificationResult>;
  refundPayment(transactionId: string, amount: number): Promise<boolean>;
}
