import { ConflictException } from '@nestjs/common';
import { MemoryMenuRepository } from '../menu/menu.repository.js';
import { MenuService } from '../menu/menu.service.js';
import { MemoryOrderRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';
import { MemoryTablesRepository } from '../tables/tables.repository.js';
import { TablesService } from '../tables/tables.service.js';

process.env.DATA_MODE = 'mock';

describe('OrdersService (in-memory fixture providers)', () => {
  const menuRepo = new MemoryMenuRepository();
  const menu = new MenuService(menuRepo);
  const ordersRepo = new MemoryOrderRepository();
  const tables = new TablesService(new MemoryTablesRepository());
  const service = new OrdersService(ordersRepo, menu, tables);
  const waiterId = '00000000-0000-4000-8000-000000000001';

  it('accepts a public order for an active table without attributing it to a staff account', async () => {
    const yesterday = new Date(Date.now() - 86_400_000)
      .toISOString()
      .slice(0, 10);
    const menuItem = await menu.create({
      name: 'Public order fixture',
      cost: null,
      price: '8.50',
      description: 'test only',
      available: true,
      date: yesterday,
    });
    const table = (await tables.list(true)).find(
      ({ code }) => code === 'Mesa 3',
    );
    expect(table).toBeDefined();

    const order = await service.createPublic({
      tableId: table!.id,
      idempotencyKey: `public-order-${Date.now()}`,
      items: [{ menuItemId: menuItem.id, quantity: '2.000' }],
    });

    expect(order.tableId).toBe(table!.id);
    expect(order.waiterId).toBeNull();
    expect(order.items[0].status).toBe('pending');
    expect(order.items[0].unitPriceSnapshot).toBe('8.50');
    const managerOrders = await service.list(undefined, waiterId, 'manager');
    expect(managerOrders.some(({ id }) => id === order.id)).toBe(true);
  });

  it('rejects public orders for tables outside the customer table range', async () => {
    const table = await tables.create({ code: 'Terraza 13', capacity: 4 });
    const menuItem = await menu.create({
      name: 'Out-of-range table fixture',
      cost: null,
      price: '8.50',
      description: 'test only',
      available: true,
      date: new Date().toISOString().slice(0, 10),
    });

    await expect(
      service.createPublic({
        tableId: table.id,
        items: [{ menuItemId: menuItem.id, quantity: '1.000' }],
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('exposes only pending lines for public tables and includes their special instructions', async () => {
    const repository = new MemoryOrderRepository();
    const pendingService = new OrdersService(repository, menu, tables);
    const menuItem = await menu.create({
      name: 'Pending table fixture',
      cost: null,
      price: '8.50',
      description: 'test only',
      available: true,
      date: new Date().toISOString().slice(0, 10),
    });
    const table = (await tables.list(true)).find(
      ({ code }) => code === 'Mesa 4',
    );
    expect(table).toBeDefined();
    const decomposedInstructions =
      'Sin cebolla ni pin\u0303a: \u00a1esta\u0301 bien!';
    const order = await pendingService.createPublic({
      tableId: table!.id,
      items: [
        {
          menuItemId: menuItem.id,
          quantity: '1.000',
          specialInstructions: decomposedInstructions,
        },
      ],
    });

    expect(await pendingService.listPublicPendingTableOrders()).toEqual([
      {
        tableId: table!.id,
        orderNo: order.orderNo,
        createdAt: order.createdAt,
        items: [
          {
            id: order.items[0].id,
            itemNameSnapshot: 'Pending table fixture',
            quantity: '1.000',
            specialInstructions:
              'Sin cebolla ni pi\u00f1a: \u00a1est\u00e1 bien!',
          },
        ],
      },
    ]);

    await pendingService.transitionItem(
      order.id,
      order.items[0].id,
      {
        status: 'accepted',
        expectedVersion: 1,
      },
      waiterId,
      'cook',
    );
    expect(await pendingService.listPublicPendingTableOrders()).toEqual([]);
  });

  it('snapshots public price and keeps each line state/version independent', async () => {
    const menuItem = await menu.create({
      name: 'Synthetic menu fixture',
      cost: '2.00',
      price: '9.25',
      description: 'test only',
      available: true,
      date: new Date().toISOString().slice(0, 10),
    });
    const order = await service.create(
      {
        items: [
          { menuItemId: menuItem.id, quantity: '1.000' },
          { menuItemId: menuItem.id, quantity: '2.000' },
        ],
      },
      waiterId,
    );
    expect(order.items.map((line) => line.unitPriceSnapshot)).toEqual([
      '9.25',
      '9.25',
    ]);

    await service.transitionItem(
      order.id,
      order.items[0].id,
      {
        status: 'accepted',
        expectedVersion: 1,
      },
      waiterId,
      'cook',
    );
    const updated = await service.get(order.id, waiterId, 'waiter');
    expect(
      updated.items.map(({ status, version }) => ({ status, version })),
    ).toEqual([
      { status: 'accepted', version: 2 },
      { status: 'pending', version: 1 },
    ]);
    await expect(
      service.transitionItem(
        order.id,
        order.items[1].id,
        {
          status: 'served',
          expectedVersion: 1,
        },
        waiterId,
        'cook',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('lets managers mark a pending item as sold while preserving normal kitchen transitions', async () => {
    const menuItem = await menu.create({
      name: 'Manager sale fixture',
      cost: null,
      price: '12.00',
      description: 'test only',
      available: true,
      date: new Date().toISOString().slice(0, 10),
    });
    const order = await service.create(
      {
        items: [{ menuItemId: menuItem.id, quantity: '1.000' }],
      },
      waiterId,
    );

    await expect(
      service.transitionItem(
        order.id,
        order.items[0].id,
        {
          status: 'served',
          expectedVersion: 1,
        },
        waiterId,
        'cook',
      ),
    ).rejects.toThrow(ConflictException);
    const soldItem = await service.transitionItem(
      order.id,
      order.items[0].id,
      {
        status: 'served',
        expectedVersion: 1,
      },
      waiterId,
      'manager',
    );

    expect(soldItem.status).toBe('served');
    expect(soldItem.version).toBe(2);
    const activeItems = (await service.listKitchenQueue()).flatMap(
      (activeOrder) => activeOrder.items,
    );
    expect(activeItems.some((item) => item.id === soldItem.id)).toBe(false);
  });

  it('lets managers apply and clear an order discount with version checks and an audit event', async () => {
    const repository = new MemoryOrderRepository();
    const totalService = new OrdersService(repository, menu, tables);
    const menuItem = await menu.create({
      name: 'Discount fixture',
      cost: null,
      price: '12.00',
      description: 'test only',
      available: true,
      date: new Date().toISOString().slice(0, 10),
    });
    const order = await totalService.create(
      {
        items: [{ menuItemId: menuItem.id, quantity: '2.000' }],
      },
      waiterId,
    );

    expect(order.subtotal).toBe('24.00');
    const discounted = await totalService.updateTotal(
      order.id,
      { total: '18.00', expectedVersion: order.version },
      waiterId,
    );
    expect(discounted.totalOverride).toBe('18.00');
    expect(discounted.version).toBe(order.version + 1);
    await expect(
      totalService.updateTotal(
        order.id,
        { total: '18.00', expectedVersion: order.version },
        waiterId,
      ),
    ).rejects.toThrow(ConflictException);
    await expect(
      totalService.updateTotal(
        order.id,
        { total: '25.00', expectedVersion: discounted.version },
        waiterId,
      ),
    ).rejects.toThrow(ConflictException);

    const restored = await totalService.updateTotal(
      order.id,
      { total: '24.00', expectedVersion: discounted.version },
      waiterId,
    );
    expect(restored.totalOverride).toBeNull();
    expect((await repository.listEvents(order.id)).map(({ eventType }) => eventType))
      .toEqual(['order.total_adjusted', 'order.total_adjusted']);
  });

  it('purges sold items older than the cutoff while retaining pending items and audit events', async () => {
    const retentionRepository = new MemoryOrderRepository();
    const retentionService = new OrdersService(
      retentionRepository,
      menu,
      tables,
    );
    const menuItem = await menu.create({
      name: 'Retention fixture',
      cost: null,
      price: '12.00',
      description: 'test only',
      available: true,
      date: new Date().toISOString().slice(0, 10),
    });
    const order = await retentionService.create(
      {
        items: [
          { menuItemId: menuItem.id, quantity: '1.000' },
          { menuItemId: menuItem.id, quantity: '1.000' },
        ],
      },
      waiterId,
    );
    await retentionService.transitionItem(
      order.id,
      order.items[0].id,
      {
        status: 'served',
        expectedVersion: 1,
      },
      waiterId,
      'manager',
    );

    const deletedCount = await retentionRepository.purgeServedItemsBefore(
      new Date(Date.now() + 60_000),
    );
    const retainedOrder = await retentionService.get(
      order.id,
      waiterId,
      'waiter',
    );
    const events = await retentionRepository.listEvents(order.id);

    expect(deletedCount).toBe(1);
    expect(
      retainedOrder.items.map(({ id, status }) => ({ id, status })),
    ).toEqual([{ id: order.items[1].id, status: 'pending' }]);
    expect(events).toHaveLength(1);
    expect(events[0].orderItemId).toBeNull();
  });
});
