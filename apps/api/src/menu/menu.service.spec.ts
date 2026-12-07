import { NotFoundException } from '@nestjs/common';
import type { CreateMenuItemInput } from '@hojaverde/contracts';
import { mockMenuItems } from './menu.mock-data.js';
import { MemoryMenuRepository } from './menu.repository.js';
import { MenuService } from './menu.service.js';

process.env.DATA_MODE = 'mock';

describe('MenuService', () => {
  let repository: MemoryMenuRepository;
  let service: MenuService;

  beforeEach(() => {
    repository = new MemoryMenuRepository();
    service = new MenuService(repository);
  });

  const menuInput: CreateMenuItemInput = {
    name: 'Daily special',
    cost: '5.25',
    price: '12.50',
    description: '',
    available: true,
    date: new Date().toISOString().slice(0, 10),
  };

  it('starts empty and stores cost independently from price', async () => {
    expect(await service.listAdmin()).toEqual([]);
    const item = await service.create(menuInput);

    expect(item.cost).toBe('5.25');
    expect(item.price).toBe('12.50');
    const [publicItem] = await service.listPublic({ date: menuInput.date });
    expect(publicItem).toMatchObject({
      id: item.id,
      price: '12.50',
    });
    expect(publicItem).not.toHaveProperty('cost');
    expect(publicItem).not.toHaveProperty('createdAt');
  });

  it('serves the published mock dishes through the public menu contract', async () => {
    const mockService = new MenuService(
      new MemoryMenuRepository(mockMenuItems),
    );

    const dishes = await mockService.listPublic();

    expect(dishes.map((dish) => dish.name)).toEqual(
      expect.arrayContaining(['Arroz con pollo', 'Bandeja paisa']),
    );
    expect(dishes).toHaveLength(mockMenuItems.length);
    expect(dishes.every((dish) => dish.available)).toBe(true);
    expect(dishes[0]).not.toHaveProperty('cost');
  });

  it('creates new entries as unavailable drafts unless explicitly published', async () => {
    const item = await service.create({ ...menuInput, available: undefined });
    expect(item.available).toBe(false);
    expect(await service.listPublic({ date: menuInput.date })).toEqual([]);
  });

  it('soft-deletes entries and prevents updating an already deleted entry', async () => {
    const item = await service.create(menuInput);
    const deleted = await service.remove(item.id);

    expect(deleted.available).toBe(false);
    expect(deleted.deletedAt).not.toBeNull();
    await expect(
      service.update(item.id, { name: 'Hidden' }),
    ).rejects.toThrow(NotFoundException);
  });
});
