import {
  createMenuItemSchema,
  createOrderSchema,
  createPublicOrderSchema,
  updateMenuItemSchema,
} from '@hojaverde/contracts';

process.env.DATA_MODE = 'mock';

describe('shared contract validation', () => {
  it('validates menu dates and money and rejects unknown fields', () => {
    const validItem = {
      name: 'Entered by a manager',
      cost: '7.25',
      price: '18.50',
      description: '',
      date: new Date().toISOString().slice(0, 10),
    };

    expect(createMenuItemSchema.safeParse(validItem).success).toBe(true);
    expect(
      createMenuItemSchema.safeParse({ ...validItem, date: '2026-02-31' })
        .success,
    ).toBe(false);
    expect(createMenuItemSchema.safeParse({ ...validItem, price: '18.5' }).success).toBe(false);
    expect(
      createMenuItemSchema.safeParse({ ...validItem, unexpected: true })
        .success,
    ).toBe(false);
  });

  it('requires at least one valid field for updates', () => {
    expect(updateMenuItemSchema.safeParse({}).success).toBe(false);
    expect(updateMenuItemSchema.safeParse({ available: true }).success).toBe(
      true,
    );
  });

  it('rejects client-supplied order status and snapshots', () => {
    const input = {
      waiterId: '00000000-0000-4000-8000-000000000001',
      items: [
        {
          menuItemId: '00000000-0000-4000-8000-000000000002',
          quantity: '1.000',
          status: 'served',
          itemNameSnapshot: 'Fake name',
          unitPriceSnapshot: '0.01',
        },
      ],
    };

    expect(createOrderSchema.safeParse(input).success).toBe(false);
  });

  it('requires an active table reference in public orders', () => {
    const input = {
      items: [{
        menuItemId: '00000000-0000-4000-8000-000000000002',
        quantity: '1.000',
      }],
    };

    expect(createPublicOrderSchema.safeParse(input).success).toBe(false);
    expect(createPublicOrderSchema.safeParse({
      ...input,
      tableId: '00000000-0000-4000-8000-000000000003',
    }).success).toBe(true);
  });
});
