import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type {
  CreateMenuItemInput,
  UpdateMenuItemInput,
} from './menu.schemas.js';

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  listAdmin() {
    return this.prisma.weeklyMenuItem.findMany({
      orderBy: [{ date: 'asc' }, { name: 'asc' }],
    });
  }

  async getAdmin(id: string) {
    const item = await this.prisma.weeklyMenuItem.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Menu item not found');
    }
    return item;
  }

  create(input: CreateMenuItemInput) {
    return this.prisma.weeklyMenuItem.create({
      data: {
        ...input,
        date: this.toDatabaseDate(input.date),
        available: input.available ?? false,
      },
    });
  }

  async update(id: string, input: UpdateMenuItemInput) {
    await this.ensureEditable(id);

    return this.prisma.weeklyMenuItem.update({
      where: { id },
      data: {
        ...input,
        ...(input.date ? { date: this.toDatabaseDate(input.date) } : {}),
      },
    });
  }

  async remove(id: string) {
    await this.ensureEditable(id);

    return this.prisma.weeklyMenuItem.update({
      where: { id },
      data: { available: false, deletedAt: new Date() },
    });
  }

  listPublic(date?: string) {
    return this.prisma.weeklyMenuItem.findMany({
      where: {
        available: true,
        deletedAt: null,
        ...(date ? { date: this.toDatabaseDate(date) } : {}),
      },
      orderBy: [{ date: 'asc' }, { name: 'asc' }],
    });
  }

  private async ensureEditable(id: string): Promise<void> {
    const item = await this.prisma.weeklyMenuItem.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!item) {
      throw new NotFoundException('Menu item not found');
    }
  }

  private toDatabaseDate(date: string): Date {
    return new Date(`${date}T00:00:00.000Z`);
  }
}
