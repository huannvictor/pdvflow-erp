import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  Inject,
  Post,
  type RawBodyRequest,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  PAYMENT_GATEWAY,
  type PaymentGatewayPort,
} from '../payment-gateway/payment-gateway.port';
import { SalesService } from '../sales/sales.service';

@Controller('payments')
export class PaymentsWebhookController {
  constructor(
    @Inject(PAYMENT_GATEWAY)
    private readonly paymentGateway: PaymentGatewayPort,
    private readonly salesService: SalesService,
  ) {}

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!req.rawBody) {
      throw new BadRequestException(
        'Raw body indisponível para validar assinatura do webhook.',
      );
    }

    const event = this.paymentGateway.verifyWebhookEvent(
      req.rawBody,
      signature,
    );

    if (event.type === 'checkout.session.completed' && event.saleId) {
      await this.salesService.confirmExternalPayment(
        event.eventId,
        event.rawEventType,
        event.saleId,
      );
    } else if (event.type === 'checkout.session.expired' && event.saleId) {
      await this.salesService.expireExternalPayment(
        event.eventId,
        event.rawEventType,
        event.saleId,
      );
    }

    return { received: true };
  }
}
