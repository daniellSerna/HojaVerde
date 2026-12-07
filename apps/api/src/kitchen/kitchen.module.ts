import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { OrdersModule } from '../orders/orders.module.js';
import { KitchenController } from './kitchen.controller.js';

@Module({
  imports: [AuthModule, OrdersModule],
  controllers: [KitchenController],
})
export class KitchenModule {}
