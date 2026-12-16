import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { SalesModule } from './sales/sales.module';
import { WebhookModule } from './webhooks/webhook.module';

@Module({
  imports: [PrismaModule, ProductsModule, SalesModule, WebhookModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
