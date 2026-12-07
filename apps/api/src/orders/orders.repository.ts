import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  orderEventSchema, orderSchema, type Order, type OrderEvent, type OrderItem,
  type OrderItemStatus, type OrderStatus,
  type UpdateOrderTotalInput,
} from '@hojaverde/contracts';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import { hasPrismaErrorCode } from '../database/prisma-errors.js';

export const ORDERS_REPOSITORY = Symbol('ORDERS_REPOSITORY');
export type NewOrderItem = Pick<OrderItem,
  'menuItemId' | 'itemNameSnapshot' | 'unitPriceSnapshot' | 'quantity' |
  'roundNo' | 'prepStation' | 'specialInstructions'>;
export interface OrderRepository {
  list(status?: OrderStatus, waiterId?: string): Promise<Order[]>;
  get(id: string): Promise<Order | null>;
  create(input: {
    tableId: string | null; waiterId: string | null; notes: string | null;
    idempotencyKey: string | null; subtotal: string; items: NewOrderItem[];
  }): Promise<Order>;
  updateTotal(input: UpdateOrderTotalInput & {
    orderId: string; actorId: string;
  }): Promise<Order>;
  transitionItem(input: {
    orderId: string; itemId: string; status: OrderItemStatus;
    expectedVersion: number; actorId: string; reason: string | null;
    allowDirectSale: boolean;
  }): Promise<OrderItem>;
  listKitchenQueue(): Promise<Order[]>;
  listEvents(orderId: string): Promise<OrderEvent[]>;
  purgeServedItemsBefore(cutoff: Date): Promise<number>;
}
const activeStatuses: OrderItemStatus[] = ['pending', 'accepted', 'preparing', 'ready'];
const transitions: Record<OrderItemStatus, readonly OrderItemStatus[]> = {
  pending: ['accepted', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: [],
  cancelled: [],
};
function canTransition(
  current: OrderItemStatus,
  next: OrderItemStatus,
  allowDirectSale: boolean,
) {
  return transitions[current].includes(next) ||
    (allowDirectSale && current === 'pending' && next === 'served');
}
const stamp = () => new Date().toISOString();
type OrderItemRecord = Prisma.OrderItemGetPayload<Record<string, never>>;
type OrderWithItemsRecord = Prisma.OrderGetPayload<{ include: { items: true } }>;
function itemSchema(item: OrderItemRecord): OrderItem {
  return {
    ...item, unitPriceSnapshot: Number(item.unitPriceSnapshot).toFixed(2),
    quantity: Number(item.quantity).toFixed(3),
    createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString(),
  };
}
function mapOrder(order: OrderWithItemsRecord): Order {
  return orderSchema.parse({
    ...order, orderNo: String(order.orderNo),
    subtotal: order.subtotal.toFixed(2),
    totalOverride: order.totalOverride?.toFixed(2) ?? null,
    createdAt: order.createdAt.toISOString(), updatedAt: order.updatedAt.toISOString(),
    submittedAt: order.submittedAt?.toISOString() ?? null, closedAt: order.closedAt?.toISOString() ?? null,
    items: order.items.map(itemSchema),
  });
}

@Injectable()
export class MemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();
  private readonly events = new Map<string, OrderEvent[]>();
  private readonly idempotency = new Map<string, string>();
  private nextOrderNo = 1;
  private nextEventNo = 1;

  async list(status?: OrderStatus, waiterId?: string) {
    return [...this.orders.values()]
      .filter((order) => (!status || order.status === status) && (!waiterId || order.waiterId === waiterId))
      .sort((a, b) => Number(a.orderNo) - Number(b.orderNo))
      .map((order) => orderSchema.parse(order));
  }
  async get(id: string) { const order = this.orders.get(id); return order ? orderSchema.parse(order) : null; }
  async create(input: { tableId: string | null; waiterId: string | null; notes: string | null; idempotencyKey: string | null; subtotal: string; items: NewOrderItem[] }) {
    if (input.idempotencyKey && this.idempotency.has(input.idempotencyKey)) {
      return this.get(this.idempotency.get(input.idempotencyKey)!) as Promise<Order>;
    }
    const now = stamp(); const id = randomUUID();
    const order = orderSchema.parse({
      id, orderNo: String(this.nextOrderNo++), tableId: input.tableId, waiterId: input.waiterId,
      status: 'submitted', version: 1, idempotencyKey: input.idempotencyKey, notes: input.notes,
      createdAt: now, updatedAt: now, submittedAt: now, closedAt: null,
      subtotal: input.subtotal, totalOverride: null,
      items: input.items.map((item) => ({
        ...item, id: randomUUID(), orderId: id, status: 'pending', version: 1,
        createdAt: now, updatedAt: now,
      })),
    });
    this.orders.set(id, order); this.events.set(id, []);
    if (input.idempotencyKey) this.idempotency.set(input.idempotencyKey, id);
    return order;
  }
  async updateTotal(input: UpdateOrderTotalInput & { orderId: string; actorId: string }) {
    const order = this.orders.get(input.orderId);
    if (!order) throw new NotFoundException('Order not found');
    if (order.version !== input.expectedVersion) throw new ConflictException('Order version is stale');
    if (order.status === 'closed' || order.status === 'cancelled') {
      throw new ConflictException('Cannot adjust a closed or cancelled order');
    }
    if (Number(input.total) > Number(order.subtotal)) {
      throw new ConflictException('Adjusted total cannot exceed the order subtotal');
    }
    const previousTotal = order.totalOverride ?? order.subtotal;
    const totalOverride = input.total === order.subtotal ? null : input.total;
    const timestamp = stamp();
    const updated = orderSchema.parse({
      ...order,
      totalOverride,
      version: order.version + 1,
      updatedAt: timestamp,
    });
    this.orders.set(order.id, updated);
    this.events.get(order.id)!.push(orderEventSchema.parse({
      id: String(this.nextEventNo++), orderId: order.id, orderItemId: null,
      actorId: input.actorId, eventType: 'order.total_adjusted',
      fromStatus: null, toStatus: null, reason: null, occurredAt: timestamp,
      metadata: {
        previousTotal,
        newTotal: input.total,
        expectedVersion: input.expectedVersion,
      },
    }));
    return updated;
  }
  async transitionItem(input: { orderId: string; itemId: string; status: OrderItemStatus; expectedVersion: number; actorId: string; reason: string | null; allowDirectSale: boolean }) {
    const order = this.orders.get(input.orderId);
    if (!order) throw new NotFoundException('Order not found');
    const index = order.items.findIndex((line) => line.id === input.itemId);
    if (index < 0) throw new NotFoundException('Order item not found');
    const current = order.items[index];
    if (current.version !== input.expectedVersion) throw new ConflictException('Order item version is stale');
    if (!canTransition(current.status, input.status, input.allowDirectSale)) {
      throw new ConflictException(`Cannot transition order item from ${current.status} to ${input.status}`);
    }
    const timestamp = stamp();
    const updated: OrderItem = { ...current, status: input.status, version: current.version + 1, updatedAt: timestamp };
    const items = [...order.items]; items[index] = updated;
    this.orders.set(order.id, orderSchema.parse({ ...order, items, updatedAt: timestamp }));
    this.events.get(order.id)!.push(orderEventSchema.parse({
      id: String(this.nextEventNo++), orderId: order.id, orderItemId: current.id,
      actorId: input.actorId, eventType: 'order_item.status_changed',
      fromStatus: current.status, toStatus: input.status, reason: input.reason,
      occurredAt: timestamp, metadata: { expectedVersion: input.expectedVersion },
    }));
    return updated;
  }
  async listKitchenQueue() {
    return [...this.orders.values()]
      .map((order) => ({ ...order, items: order.items.filter((item) => activeStatuses.includes(item.status)) }))
      .filter((order) => order.items.length > 0)
      .sort((a, b) => Number(a.orderNo) - Number(b.orderNo))
      .map((order) => orderSchema.parse(order));
  }
  async purgeServedItemsBefore(cutoff: Date) {
    let deletedCount = 0;
    for (const [orderId, order] of this.orders) {
      const expiredIds = new Set(
        order.items
          .filter(
            (item) =>
              item.status === 'served' && new Date(item.updatedAt) < cutoff,
          )
          .map((item) => item.id),
      );
      if (expiredIds.size === 0) continue;

      const items = order.items.filter((item) => !expiredIds.has(item.id));
      this.orders.set(orderId, orderSchema.parse({ ...order, items }));
      this.events.set(
        orderId,
        (this.events.get(orderId) ?? []).map((event) =>
          event.orderItemId && expiredIds.has(event.orderItemId)
            ? orderEventSchema.parse({ ...event, orderItemId: null })
            : event,
        ),
      );
      deletedCount += expiredIds.size;
    }
    return deletedCount;
  }
  async listEvents(orderId: string) { return [...(this.events.get(orderId) ?? [])]; }
}

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
  constructor(private readonly prisma: PrismaService) {}
  async list(status?: OrderStatus, waiterId?: string) {
    return (await this.prisma.order.findMany({
      where: { ...(status ? { status } : {}), ...(waiterId ? { waiterId } : {}) },
      include: { items: true }, orderBy: { orderNo: 'asc' },
    })).map(mapOrder);
  }
  async get(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: { items: true } });
    return order ? mapOrder(order) : null;
  }
  async create(input: { tableId: string | null; waiterId: string | null; notes: string | null; idempotencyKey: string | null; subtotal: string; items: NewOrderItem[] }) {
    try {
      if (input.tableId) {
        const table = await this.prisma.diningTable.findFirst({
          where: { id: input.tableId, active: true, deletedAt: null }, select: { id: true },
        });
        if (!table) throw new ConflictException('Table is not active');
      }
      const existing = input.idempotencyKey
        ? await this.prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: { items: true } })
        : null;
      if (existing) return mapOrder(existing);
      return mapOrder(await this.prisma.order.create({
        data: {
          tableId: input.tableId, waiterId: input.waiterId, notes: input.notes,
          subtotal: input.subtotal,
          idempotencyKey: input.idempotencyKey, status: 'submitted', submittedAt: new Date(),
          items: { create: input.items.map((item) => ({ ...item, quantity: item.quantity })) },
        },
        include: { items: true },
      }));
    } catch (error) {
      if (hasPrismaErrorCode(error, 'P2002') && input.idempotencyKey) {
        const existing = await this.prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: { items: true } });
        if (existing) return mapOrder(existing);
      }
      throw error;
    }
  }
  async updateTotal(input: UpdateOrderTotalInput & { orderId: string; actorId: string }) {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.order.findUnique({
        where: { id: input.orderId },
      });
      if (!current) throw new NotFoundException('Order not found');
      if (current.version !== input.expectedVersion) {
        throw new ConflictException('Order version is stale');
      }
      if (current.status === 'closed' || current.status === 'cancelled') {
        throw new ConflictException('Cannot adjust a closed or cancelled order');
      }
      const total = new Prisma.Decimal(input.total);
      if (total.greaterThan(current.subtotal)) {
        throw new ConflictException('Adjusted total cannot exceed the order subtotal');
      }
      const previousTotal = current.totalOverride ?? current.subtotal;
      const totalOverride = total.equals(current.subtotal) ? null : total;
      const result = await transaction.order.updateMany({
        where: {
          id: input.orderId,
          version: input.expectedVersion,
          status: { notIn: ['closed', 'cancelled'] },
        },
        data: {
          totalOverride,
          version: { increment: 1 },
        },
      });
      if (result.count !== 1) throw new ConflictException('Order version is stale');
      await transaction.orderEvent.create({
        data: {
          orderId: input.orderId,
          actorId: input.actorId,
          eventType: 'order.total_adjusted',
          metadata: {
            previousTotal: previousTotal.toFixed(2),
            newTotal: input.total,
            expectedVersion: input.expectedVersion,
          },
        },
      });
      return mapOrder(await transaction.order.findUniqueOrThrow({
        where: { id: input.orderId },
        include: { items: true },
      }));
    });
  }
  async transitionItem(input: { orderId: string; itemId: string; status: OrderItemStatus; expectedVersion: number; actorId: string; reason: string | null; allowDirectSale: boolean }) {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.orderItem.findFirst({
        where: { id: input.itemId, orderId: input.orderId },
      });
      if (!current) throw new NotFoundException('Order item not found');
      if (current.version !== input.expectedVersion) throw new ConflictException('Order item version is stale');
      if (!canTransition(current.status as OrderItemStatus, input.status, input.allowDirectSale)) {
        throw new ConflictException(`Cannot transition order item from ${current.status} to ${input.status}`);
      }
      const result = await transaction.orderItem.updateMany({
        where: { id: input.itemId, orderId: input.orderId, version: input.expectedVersion, status: current.status },
        data: { status: input.status, version: { increment: 1 } },
      });
      if (result.count !== 1) throw new ConflictException('Order item version is stale');
      await transaction.orderEvent.create({
        data: {
          orderId: input.orderId, orderItemId: input.itemId, actorId: input.actorId,
          eventType: 'order_item.status_changed', fromStatus: current.status,
          toStatus: input.status, reason: input.reason,
          metadata: { expectedVersion: input.expectedVersion },
        },
      });
      return itemSchema(await transaction.orderItem.findUniqueOrThrow({ where: { id: input.itemId } }));
    });
  }
  async listKitchenQueue() {
    const orders = await this.prisma.order.findMany({
      where: { items: { some: { status: { in: activeStatuses } } } },
      include: { items: { where: { status: { in: activeStatuses } }, orderBy: [{ roundNo: 'asc' }, { createdAt: 'asc' }] } },
      orderBy: { orderNo: 'asc' },
    });
    return orders.map(mapOrder);
  }
  async purgeServedItemsBefore(cutoff: Date) {
    const result = await this.prisma.orderItem.deleteMany({
      where: { status: 'served', updatedAt: { lt: cutoff } },
    });
    return result.count;
  }
  async listEvents(orderId: string) {
    const rows = await this.prisma.orderEvent.findMany({ where: { orderId }, orderBy: { occurredAt: 'asc' } });
    return rows.map((row) => orderEventSchema.parse({
      ...row, id: String(row.id), occurredAt: row.occurredAt.toISOString(),
    }));
  }
}
