import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  createOrderSchema,
  orderStatusQuerySchema,
  transitionOrderItemSchema,
  updateOrderTotalSchema,
  type CreateOrderInput,
  type OrderStatusQuery,
  type TransitionOrderItemInput,
  type UpdateOrderTotalInput,
} from '@hojaverde/contracts';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { OrdersService } from './orders.service.js';

type UserRequest = Request & {
  user: { sub: string; role: 'waiter' | 'cook' | 'manager' };
};

@Controller('orders')
@UseGuards(AccessTokenGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @Roles('waiter', 'manager')
  list(
    @Query(new ZodValidationPipe(orderStatusQuerySchema))
    query: OrderStatusQuery,
    @Req() request: UserRequest,
  ) {
    return this.ordersService.list(
      query.status,
      request.user.sub,
      request.user.role,
    );
  }

  @Get(':id')
  @Roles('waiter', 'manager')
  get(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Req() request: UserRequest,
  ) {
    return this.ordersService.get(id, request.user.sub, request.user.role);
  }

  @Post()
  @Roles('waiter')
  create(
    @Body(new ZodValidationPipe(createOrderSchema)) body: CreateOrderInput,
    @Req() request: UserRequest,
  ) {
    return this.ordersService.create(body, request.user.sub);
  }

  @Patch(':orderId/items/:itemId/status')
  @Roles('cook', 'manager')
  transitionItem(
    @Param('orderId', new ParseUUIDPipe({ version: '4' })) orderId: string,
    @Param('itemId', new ParseUUIDPipe({ version: '4' })) itemId: string,
    @Body(new ZodValidationPipe(transitionOrderItemSchema))
    body: TransitionOrderItemInput,
    @Req() request: UserRequest,
  ) {
    return this.ordersService.transitionItem(
      orderId,
      itemId,
      body,
      request.user.sub,
      request.user.role,
    );
  }

  @Patch(':orderId/total')
  @Roles('manager')
  updateTotal(
    @Param('orderId', new ParseUUIDPipe({ version: '4' })) orderId: string,
    @Body(new ZodValidationPipe(updateOrderTotalSchema))
    body: UpdateOrderTotalInput,
    @Req() request: UserRequest,
  ) {
    return this.ordersService.updateTotal(orderId, body, request.user.sub);
  }
}
