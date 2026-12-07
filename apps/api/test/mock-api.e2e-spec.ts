import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { randomBytes } from 'node:crypto';
import { mockStaffAccounts } from '../src/auth/auth.repository.js';
import { hashPassword } from '../src/auth/password.js';
import type { StaffRole } from '../src/auth/types.js';

process.env.DATA_MODE = 'mock';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
const { AppModule } = await import('../src/app.module.js');

const users = {
  manager: { id: '00000000-0000-4000-8000-000000000001', username: 'qa-manager', role: 'manager' as const },
  waiter: { id: '00000000-0000-4000-8000-000000000002', username: 'qa-waiter', role: 'waiter' as const },
  cook: { id: '00000000-0000-4000-8000-000000000003', username: 'qa-cook', role: 'cook' as const },
};
const password = `${randomBytes(24).toString('base64url')}A1`;
const itemFixture = {
  name: 'QA menu item',
  cost: '3.25',
  price: '8.75',
  description: 'Synthetic fixture',
  available: true,
  date: new Date().toISOString().slice(0, 10),
};

describe('Mock API contracts (database-free e2e)', () => {
  let app: INestApplication;
  let managerToken: string;
  let waiterToken: string;
  let cookToken: string;

  beforeEach(async () => {
    mockStaffAccounts.clear();
    const passwordHash = await hashPassword(password);
    for (const user of Object.values(users)) {
      mockStaffAccounts.set(user.id, {
        ...user,
        passwordHash,
        displayName: `QA ${user.role}`,
        active: true,
      });
    }
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    const login = async (username: string) => {
      const response = await request(app.getHttpServer())
        .post('/auth/login').send({ username, password }).expect(201);
      return response.body.accessToken as string;
    };
    managerToken = await login(users.manager.username);
    waiterToken = await login(users.waiter.username);
    cookToken = await login(users.cook.username);
  });

  afterEach(async () => {
    await app.close();
    mockStaffAccounts.clear();
  });

  async function createMenuItem(token = managerToken) {
    return request(app.getHttpServer()).post('/menu/admin')
      .set('Authorization', `Bearer ${token}`)
      .send(itemFixture).expect(201);
  }

  it('authenticates staff and enforces manager-only catalog administration', async () => {
    await request(app.getHttpServer()).get('/auth/me')
      .set('Authorization', `Bearer ${waiterToken}`)
      .expect(200, { id: users.waiter.id, displayName: 'QA waiter', role: 'waiter' });
    await request(app.getHttpServer()).post('/menu/admin').send(itemFixture).expect(401);
    await request(app.getHttpServer()).post('/menu/admin')
      .set('Authorization', `Bearer ${waiterToken}`).send(itemFixture).expect(403);

    const created = await createMenuItem();
    const publicItem = await request(app.getHttpServer())
      .get(`/menu/public/${created.body.id}`).expect(200);
    expect(publicItem.body).toEqual(expect.objectContaining({
      name: itemFixture.name, price: itemFixture.price,
    }));
    expect(publicItem.body).not.toHaveProperty('cost');
  });

  it('supports manager category, business, staff, and table administration', async () => {
    const category = await request(app.getHttpServer()).post('/menu/admin/categories')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'QA category', sortOrder: 2 }).expect(201);
    await request(app.getHttpServer()).get('/menu/categories').expect(200)
      .expect((response) => expect(response.body).toContainEqual(category.body));

    await request(app.getHttpServer()).patch('/business/admin')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ name: 'QA business', welcomeMessage: null }).expect(200);
    await request(app.getHttpServer()).get('/business/public').expect(200)
      .expect(({ body }) => expect(body.name).toBe('QA business'));

    const staff = await request(app.getHttpServer()).post('/staff')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        username: 'qa-new-waiter', password: `${password}-staff`,
        displayName: 'QA New Waiter', role: 'waiter',
      }).expect(201);
    expect(staff.body).not.toHaveProperty('passwordHash');
    await request(app.getHttpServer()).get('/staff')
      .set('Authorization', `Bearer ${managerToken}`).expect(200);

    const table = await request(app.getHttpServer()).post('/tables/admin')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ code: 'QA-1', capacity: 4 }).expect(201);
    await request(app.getHttpServer()).get('/tables')
      .set('Authorization', `Bearer ${waiterToken}`).expect(200)
      .expect(({ body }) => expect(body).toContainEqual(table.body));
  });

  it('uses the token waiter and public menu price for snapshots; line transitions are isolated', async () => {
    const menuItem = await createMenuItem();
    await request(app.getHttpServer()).post('/orders')
      .set('Authorization', `Bearer ${waiterToken}`)
      .send({ waiterId: users.manager.id, items: [
        { menuItemId: menuItem.body.id, quantity: '1.000' },
        { menuItemId: menuItem.body.id, quantity: '2.000' },
      ] }).expect(400);
    const order = await request(app.getHttpServer()).post('/orders')
      .set('Authorization', `Bearer ${waiterToken}`)
      .send({ items: [
        { menuItemId: menuItem.body.id, quantity: '1.000' },
        { menuItemId: menuItem.body.id, quantity: '2.000' },
      ] }).expect(201);
    expect(order.body.waiterId).toBe(users.waiter.id);
    const [first, second] = order.body.items;
    expect(first.unitPriceSnapshot).toBe(itemFixture.price);
    expect(first).not.toHaveProperty('unitCostSnapshot');

    await request(app.getHttpServer())
      .patch(`/orders/${order.body.id}/items/${first.id}/status`)
      .set('Authorization', `Bearer ${cookToken}`)
      .send({ status: 'accepted', expectedVersion: 1, actorId: users.manager.id })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/orders/${order.body.id}/items/${first.id}/status`)
      .set('Authorization', `Bearer ${cookToken}`)
      .send({ status: 'accepted', expectedVersion: 1 })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/orders/${order.body.id}/items/${second.id}/status`)
      .set('Authorization', `Bearer ${cookToken}`)
      .send({ status: 'served', expectedVersion: 1 })
      .expect(409);

    const fetched = await request(app.getHttpServer())
      .get(`/orders/${order.body.id}`)
      .set('Authorization', `Bearer ${waiterToken}`).expect(200);
    expect(fetched.body.items).toEqual([
      expect.objectContaining({ id: first.id, status: 'accepted', version: 2 }),
      expect.objectContaining({ id: second.id, status: 'pending', version: 1 }),
    ]);
    await request(app.getHttpServer()).get('/kitchen/queue')
      .set('Authorization', `Bearer ${waiterToken}`).expect(403);
    await request(app.getHttpServer()).get('/kitchen/queue')
      .set('Authorization', `Bearer ${cookToken}`).expect(200);
  });

  it('limits waiters to their own orders and returns unset real business fields as null', async () => {
    const publicSettings = await request(app.getHttpServer()).get('/business/public').expect(200);
    expect(publicSettings.body.name).toBeNull();
    const menuItem = await createMenuItem();
    const order = await request(app.getHttpServer()).post('/orders')
      .set('Authorization', `Bearer ${waiterToken}`)
      .send({ items: [{ menuItemId: menuItem.body.id, quantity: '1.000' }] }).expect(201);
    const otherWaiterId = '00000000-0000-4000-8000-000000000004';
    const otherHash = await hashPassword(password);
    mockStaffAccounts.set(otherWaiterId, {
      id: otherWaiterId, username: 'another-waiter', displayName: 'Other waiter',
      role: 'waiter' as StaffRole, passwordHash: otherHash, active: true,
    });
    const otherLogin = await request(app.getHttpServer()).post('/auth/login')
      .send({ username: 'another-waiter', password }).expect(201);
    await request(app.getHttpServer()).get(`/orders/${order.body.id}`)
      .set('Authorization', `Bearer ${otherLogin.body.accessToken}`).expect(404);
  });
});
