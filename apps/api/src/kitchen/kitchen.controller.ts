import { Controller, Get, UseGuards } from '@nestjs/common';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { OrdersService } from '../orders/orders.service.js';

@Controller('kitchen')
@UseGuards(AccessTokenGuard, RolesGuard)
export class KitchenController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('queue')
  @Roles('cook', 'manager')
  queue() {
    return this.ordersService.listKitchenQueue();
  }
}
