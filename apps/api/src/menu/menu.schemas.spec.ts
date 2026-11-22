import {
  createMenuItemSchema,
  updateMenuItemSchema,
} from './menu.schemas.js';

describe('weekly menu validation', () => {
  it('requires a valid date, non-negative prices, and rejects unknown fields', () => {
    const validItem = {
      name: 'Entered by a manager',
      price: 18.5,
      description: '',
      date: '2026-11-23',
    };

    expect(createMenuItemSchema.safeParse(validItem).success).toBe(true);
    expect(
      createMenuItemSchema.safeParse({ ...validItem, date: '2026-02-31' })
        .success,
    ).toBe(false);
    expect(
      createMenuItemSchema.safeParse({ ...validItem, price: -1 }).success,
    ).toBe(false);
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
});
