import { NotFoundException } from '@nestjs/common';
import { MenuService } from './menu.service.js';

describe('MenuService', () => {
  const prisma = {
    weeklyMenuItem: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };
  let service: MenuService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new MenuService(prisma as never);
  });

  it('creates new entries as unavailable drafts unless explicitly published', async () => {
    prisma.weeklyMenuItem.create.mockResolvedValue({ id: 'item-1' });
    await service.create({
      name: 'Provided by administrator',
      price: 12.5,
      description: '',
      date: '2026-11-23',
    });

    expect(prisma.weeklyMenuItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        available: false,
        date: new Date('2026-11-23T00:00:00.000Z'),
      }),
    });
  });

  it('filters public results to available, non-deleted entries and an optional date', async () => {
    prisma.weeklyMenuItem.findMany.mockResolvedValue([]);
    await service.listPublic('2026-11-23');

    expect(prisma.weeklyMenuItem.findMany).toHaveBeenCalledWith({
      where: {
        available: true,
        deletedAt: null,
        date: new Date('2026-11-23T00:00:00.000Z'),
      },
      orderBy: [{ date: 'asc' }, { name: 'asc' }],
    });
  });

  it('soft-deletes entries and prevents updating an already deleted entry', async () => {
    prisma.weeklyMenuItem.findFirst.mockResolvedValue({ id: 'item-1' });
    prisma.weeklyMenuItem.update.mockResolvedValue({ id: 'item-1' });
    await service.remove('item-1');

    expect(prisma.weeklyMenuItem.update).toHaveBeenCalledWith({
      where: { id: 'item-1' },
      data: { available: false, deletedAt: expect.any(Date) },
    });

    prisma.weeklyMenuItem.findFirst.mockResolvedValue(null);
    await expect(service.update('deleted', { name: 'Hidden' })).rejects.toThrow(
      NotFoundException,
    );
  });
});
