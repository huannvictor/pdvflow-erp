import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import {
  CheckoutSessionResult,
  CreateCheckoutSessionInput,
  PaymentGatewayPort,
  VerifiedWebhookEvent,
} from './payment-gateway.port';
import Stripe from 'stripe';

@Injectable()
export class StripePaymentGatewayAdapter implements PaymentGatewayPort {
  private readonly stripe: Stripe;
  private readonly logger = new Logger(StripePaymentGatewayAdapter.name);

  constructor() {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new InternalServerErrorException(
        'Secret key do Stripe não configurada no ambiente.',
      );
    }
    this.stripe = new Stripe(secretKey);
  }

  async createCheckoutSession(
    input: CreateCheckoutSessionInput,
  ): Promise<CheckoutSessionResult> {
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:4200';
    const enablePix = process.env.STRIPE_ENABLE_PIX === 'true';

    const allowedPaymentMethodTypes: Stripe.Checkout.SessionCreateParams.AllowedPaymentMethodType[] =
      input.paymentMethod === 'PIX' && enablePix ? ['pix', 'card'] : ['card'];

    const expiredAt = Math.floor(Date.now() / 1000) + 30 * 60;

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      allowed_payment_method_types: allowedPaymentMethodTypes,
      client_reference_id: input.saleId,
      metadata: {
        saleId: input.saleId,
        receiptNumber: String(input.receiptNumber),
      },
      expires_at: expiredAt,
      line_items: input.items.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: 'brl',
          unit_amount: Math.round(item.unitPrice * 100),
          product_data: {
            name: item.name,
          },
        },
      })),
      success_url: `${frontendUrl}/pdv?checkout=success&saleId=${input.saleId}`,
      cancel_url: `${frontendUrl}/pdv?checkout=cancelled&saleId=${input.saleId}`,
    });

    if (!session.url) {
      throw new InternalServerErrorException(
        'Stripe não retornou uma url de checkout',
      );
    }

    return {
      externalId: session.id,
      checkoutUrl: session.url,
    };
  }

  verifyWebhookEvent(rawBody: Buffer, signature: string): VerifiedWebhookEvent {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new InternalServerErrorException(
        'STRIPE_WEBHOOK_SECRET não configurado no ambiente',
      );
    }

    if (!rawBody || !signature) {
      throw new BadRequestException(
        'Payload bruto ou cabeçalho stripe-signature ausente.',
      );
    }

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Assinatura do webhook inválida | motivo=${message}`);
      throw new BadRequestException('Assinatura do webhook Stripe inválida.');
    }

    if (
      event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.expired'
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      const saleId =
        session.metadata?.saleId ?? session.client_reference_id ?? undefined;

      return {
        eventId: event.id,
        type: event.type,
        rawEventType: event.type,
        saleId,
      };
    }

    return {
      eventId: event.id,
      type: 'ignored',
      rawEventType: event.type,
    };
  }
}
