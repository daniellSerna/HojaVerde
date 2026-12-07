import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { getDataMode } from '../database/data-mode.js';
import { MenuModule } from '../menu/menu.module.js';
import { TablesModule } from '../tables/tables.module.js';
import { OrdersController } from './orders.controller.js';
import { PublicOrdersController } from './public-orders.controller.js';
import {
  MemoryOrderRepository, ORDERS_REPOSITORY, PrismaOrderRepository,
} from './orders.repository.js';
import { OrdersService } from './orders.service.js';
import { SoldOrderHistoryRetentionService } from './sold-order-history-retention.service.js';

const isPostgres = getDataMode() === 'postgres';

@Module({
  imports: [AuthModule, MenuModule, TablesModule, ...(isPostgres ? [DatabaseModule] : [])],
  controllers: [OrdersController, PublicOrdersController],
  providers: [
    OrdersService,
    SoldOrderHistoryRetentionService,
    ...(isPostgres
      ? [PrismaOrderRepository, { provide: ORDERS_REPOSITORY, useExisting: PrismaOrderRepository }]
      : [MemoryOrderRepository, { provide: ORDERS_REPOSITORY, useExisting: MemoryOrderRepository }]),
  ],
  exports: [OrdersService, ORDERS_REPOSITORY],
})
export class OrdersModule {}
