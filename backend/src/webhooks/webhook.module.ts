import { Module } from '@nestjs/common';
import { PaymentGatewayModule } from '../payment-gateway/payment-gateway.module';
import { SalesModule } from '../sales/sales.module';
import { PaymentsWebhookController } from './payments-webhook.controller';

@Module({
  imports: [PaymentGatewayModule, SalesModule],
  controllers: [PaymentsWebhookController],
})
export class WebhookModule {}
