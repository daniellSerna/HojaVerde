import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  orderItemSchema,
  orderSchema,
  publicPendingTableOrderSchema,
  type CreateOrderInput,
  type CreatePublicOrderInput,
  type Order,
  type OrderItem,
  type OrderStatus,
  type TransitionOrderItemInput,
  type UpdateOrderTotalInput,
} from '@hojaverde/contracts';
import type { StaffRole } from '../auth/types.js';
import { MenuService } from '../menu/menu.service.js';
import { TablesService } from '../tables/tables.service.js';
import {
  ORDERS_REPOSITORY,
  type NewOrderItem,
  type OrderRepository,
} from './orders.repository.js';

@Injectable()
export class OrdersService {
  constructor(
    @Inject(ORDERS_REPOSITORY) private readonly repository: OrderRepository,
    private readonly menuService: MenuService,
    private readonly tablesService: TablesService,
  ) {}

  async list(
    status: OrderStatus | undefined,
    staffId: string,
    role: StaffRole,
  ): Promise<Order[]> {
    return (
      await this.repository.list(
        status,
        role === 'waiter' ? staffId : undefined,
      )
    ).map((order) => orderSchema.parse(order));
  }
  async get(id: string, staffId: string, role: StaffRole): Promise<Order> {
    const order = await this.repository.get(id);
    if (!order || (role === 'waiter' && order.waiterId !== staffId)) {
      throw new NotFoundException('Order not found');
    }
    return orderSchema.parse(order);
  }
  async create(input: CreateOrderInput, waiterId: string): Promise<Order> {
    return this.createOrder(input, waiterId);
  }
  async updateTotal(
    orderId: string,
    input: UpdateOrderTotalInput,
    actorId: string,
  ): Promise<Order> {
    return orderSchema.parse(
      await this.repository.updateTotal({ ...input, orderId, actorId }),
    );
  }
  async createPublic(input: CreatePublicOrderInput): Promise<Order> {
    return this.createOrder(input, null, true);
  }
  private async createOrder(
    input: CreateOrderInput,
    waiterId: string | null,
    publicOrder = false,
  ): Promise<Order> {
    if (input.idempotencyKey && input.idempotencyKey.length > 120) {
      throw new BadRequestException(
        'idempotencyKey cannot exceed 120 characters',
      );
    }
    if (input.tableId || publicOrder) {
      const tables = await this.tablesService.list(true);
      const selectedTable = tables.find((table) => table.id === input.tableId);
      if (!selectedTable) {
        throw new ConflictException('Table is not active');
      }
      if (publicOrder && !isPublicTableCode(selectedTable.code)) {
        throw new ConflictException(
          'Public orders must use a table from 1 to 12',
        );
      }
    }
    const availableItems = new Map(
      (await this.menuService.listPublic()).map((item) => [item.id, item]),
    );
    const items: NewOrderItem[] = input.items.map((requested) => {
      const menuItem = availableItems.get(requested.menuItemId);
      if (!menuItem)
        throw new ConflictException(
          `Menu item ${requested.menuItemId} is not currently available`,
        );
      return {
        menuItemId: menuItem.id,
        itemNameSnapshot: menuItem.name,
        unitPriceSnapshot: menuItem.price,
        quantity: requested.quantity,
        roundNo: requested.roundNo ?? 1,
        prepStation: requested.prepStation ?? null,
        specialInstructions:
          requested.specialInstructions?.normalize('NFC') ?? null,
      };
    });
    const subtotalCents = items.reduce(
      (total, item) =>
        total +
        Math.round(
          Number(item.unitPriceSnapshot) * 100 * Number(item.quantity),
        ),
      0,
    );
    return orderSchema.parse(
      await this.repository.create({
        tableId: input.tableId ?? null,
        waiterId,
        notes: input.notes ?? null,
        idempotencyKey: input.idempotencyKey ?? null,
        subtotal: (subtotalCents / 100).toFixed(2),
        items,
      }),
    );
  }
  async transitionItem(
    orderId: string,
    itemId: string,
    input: TransitionOrderItemInput,
    actorId: string,
    actorRole: StaffRole,
  ): Promise<OrderItem> {
    const item = await this.repository.transitionItem({
      orderId,
      itemId,
      status: input.status,
      expectedVersion: input.expectedVersion,
      actorId,
      reason: input.reason ?? null,
      allowDirectSale: actorRole === 'manager',
    });
    return orderItemSchema.parse(item);
  }
  async listKitchenQueue() {
    return (await this.repository.listKitchenQueue()).map((order) =>
      orderSchema.parse(order),
    );
  }
  async listPublicPendingTableOrders() {
    const publicTableIds = new Set(
      (await this.tablesService.list(true))
        .filter((table) => isPublicTableCode(table.code))
        .map((table) => table.id),
    );
    const activeOrders = await this.repository.listKitchenQueue();
    return activeOrders.flatMap((order) => {
      if (!order.tableId || !publicTableIds.has(order.tableId)) return [];
      const items = order.items.filter((item) => item.status === 'pending');
      if (items.length === 0) return [];
      return [
        publicPendingTableOrderSchema.parse({
          tableId: order.tableId,
          orderNo: order.orderNo,
          createdAt: order.createdAt,
          items: items.map(
            ({ id, itemNameSnapshot, quantity, specialInstructions }) => ({
              id,
              itemNameSnapshot,
              quantity,
              specialInstructions,
            }),
          ),
        }),
      ];
    });
  }
}

function isPublicTableCode(code: string) {
  const match = /^(?:mesa\s*)?0*(\d{1,2})$/i.exec(code.trim());
  const number = match ? Number(match[1]) : 0;
  return number >= 1 && number <= 12;
}
