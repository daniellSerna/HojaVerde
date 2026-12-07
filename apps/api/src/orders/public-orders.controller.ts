import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  createPublicOrderSchema,
  type CreatePublicOrderInput,
} from '@hojaverde/contracts';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { OrdersService } from './orders.service.js';

@Controller('orders/public')
export class PublicOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('pending')
  listPending() {
    return this.ordersService.listPublicPendingTableOrders();
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createPublicOrderSchema))
    body: CreatePublicOrderInput,
  ) {
    return this.ordersService.createPublic(body);
  }
}
