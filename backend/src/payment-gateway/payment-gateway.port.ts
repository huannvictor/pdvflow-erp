export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface CheckoutItemInput {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateCheckoutSessionInput {
  saleId: string;
  receiptNumber: number;
  paymentMethod: string;
  items: CheckoutItemInput[];
}

export interface CheckoutSessionResult {
  externalId: string;
  checkoutUrl: string;
}

export interface VerifiedWebhookEvent {
  eventId: string;
  type: 'checkout.session.completed' | 'checkout.session.expired' | 'ignored';
  rawEventType: string;
  saleId?: string;
}

export interface PaymentGatewayPort {
  createCheckoutSession(
    input: CreateCheckoutSessionInput,
  ): Promise<CheckoutSessionResult>;

  verifyWebhookEvent(rawBody: Buffer, signature: string): VerifiedWebhookEvent;
}
