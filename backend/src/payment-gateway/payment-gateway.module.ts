import { Module } from '@nestjs/common';
import { PAYMENT_GATEWAY } from './payment-gateway.port';
import { StripePaymentGatewayAdapter } from './stripe-payment-gateway.adapter';

@Module({
  providers: [
    {
      provide: PAYMENT_GATEWAY,
      useClass: StripePaymentGatewayAdapter,
    },
  ],
  exports: [PAYMENT_GATEWAY],
})
export class PaymentGatewayModule {}
