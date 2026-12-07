import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  menuCategorySchema,
  menuItemSchema,
  type CreateMenuCategoryInput,
  type CreateMenuItemInput,
  type MenuCategory,
  type MenuItem,
  type UpdateMenuCategoryInput,
  type UpdateMenuItemInput,
} from '@hojaverde/contracts';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service.js';
import { hasPrismaErrorCode } from '../database/prisma-errors.js';

export const MENU_REPOSITORY = Symbol('MENU_REPOSITORY');
export interface MenuRepository {
  listAdmin(): Promise<MenuItem[]>;
  get(id: string): Promise<MenuItem | null>;
  create(input: CreateMenuItemInput): Promise<MenuItem>;
  update(id: string, input: UpdateMenuItemInput): Promise<MenuItem>;
  remove(id: string): Promise<MenuItem>;
  listPublic(date?: string, categoryId?: string): Promise<MenuItem[]>;
  listCategories(activeOnly?: boolean): Promise<MenuCategory[]>;
  createCategory(input: CreateMenuCategoryInput): Promise<MenuCategory>;
  updateCategory(id: string, input: UpdateMenuCategoryInput): Promise<MenuCategory>;
  removeCategory(id: string): Promise<MenuCategory>;
}

const now = () => new Date().toISOString();
const emptyFields = { categoryId: null, categoryName: null, imageUrl: null };

@Injectable()
export class MemoryMenuRepository implements MenuRepository {
  protected readonly items = new Map<string, MenuItem>();
  protected readonly categories = new Map<string, MenuCategory>();

  constructor(initialItems: readonly MenuItem[] = []) {
    for (const item of initialItems) {
      const validatedItem = menuItemSchema.parse(item);
      this.items.set(validatedItem.id, validatedItem);
    }
  }

  async listAdmin() {
    return [...this.items.values()].sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  }
  async get(id: string) { return this.items.get(id) ?? null; }
  async create(input: CreateMenuItemInput) {
    const timestamp = now();
    const category = input.categoryId ? this.categories.get(input.categoryId) : undefined;
    const item = menuItemSchema.parse({
      id: randomUUID(), ...emptyFields, ...input, categoryName: category?.name ?? null,
      cost: input.cost ?? null, imageUrl: input.imageUrl ?? null,
      available: input.available ?? false, createdAt: timestamp, updatedAt: timestamp, deletedAt: null,
    });
    this.items.set(item.id, item);
    return item;
  }
  async update(id: string, input: UpdateMenuItemInput) {
    const current = this.items.get(id);
    if (!current) throw new NotFoundException('Menu item not found');
    const category = input.categoryId === undefined
      ? undefined
      : input.categoryId ? this.categories.get(input.categoryId) : null;
    const item = menuItemSchema.parse({
      ...current, ...input,
      ...(input.categoryId !== undefined ? { categoryName: category?.name ?? null } : {}),
      updatedAt: now(),
    });
    this.items.set(id, item);
    return item;
  }
  async remove(id: string) {
    const current = await this.get(id);
    if (!current) throw new NotFoundException('Menu item not found');
    const item = menuItemSchema.parse({ ...current, available: false, deletedAt: now(), updatedAt: now() });
    this.items.set(id, item);
    return item;
  }
  async listPublic(date?: string, categoryId?: string) {
    return [...this.items.values()].filter((item) =>
      item.available && item.deletedAt === null &&
      (date === undefined || item.date === date) &&
      (categoryId === undefined || item.categoryId === categoryId),
    ).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  }
  async listCategories(activeOnly = false) {
    return [...this.categories.values()]
      .filter((category) => !activeOnly || category.active)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  }
  async createCategory(input: CreateMenuCategoryInput) {
    if ([...this.categories.values()].some((category) => category.name === input.name)) {
      throw new ConflictException('Menu category name is already in use');
    }
    const category = menuCategorySchema.parse({
      id: randomUUID(), name: input.name, sortOrder: input.sortOrder ?? 0, active: input.active ?? true,
    });
    this.categories.set(category.id, category);
    return category;
  }
  async updateCategory(id: string, input: UpdateMenuCategoryInput) {
    const current = this.categories.get(id);
    if (!current) throw new NotFoundException('Menu category not found');
    if ([...this.categories.values()].some((category) => category.id !== id && category.name === input.name)) {
      throw new ConflictException('Menu category name is already in use');
    }
    const category = menuCategorySchema.parse({ ...current, ...input });
    this.categories.set(id, category);
    for (const [itemId, item] of this.items) {
      if (item.categoryId === id) this.items.set(itemId, menuItemSchema.parse({ ...item, categoryName: category.name }));
    }
    return category;
  }
  async removeCategory(id: string) {
    const current = this.categories.get(id);
    if (!current) throw new NotFoundException('Menu category not found');
    const category = menuCategorySchema.parse({ ...current, active: false });
    this.categories.set(id, category);
    return category;
  }
}

function decimal(value: Prisma.Decimal | null): string | null {
  return value === null ? null : value.toFixed(2);
}
function dateOnly(value: Date | string) {
  return typeof value === 'string' ? value.slice(0, 10) : value.toISOString().slice(0, 10);
}
type MenuItemRecord = Prisma.WeeklyMenuItemGetPayload<{ include: { category: true } }>;
function mapItem(item: MenuItemRecord): MenuItem {
  return menuItemSchema.parse({
    ...item, date: dateOnly(item.date), cost: decimal(item.cost), price: decimal(item.price),
    categoryName: item.category?.name ?? null,
    createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString(),
    deletedAt: item.deletedAt?.toISOString() ?? null,
  });
}

@Injectable()
export class PrismaMenuRepository implements MenuRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listAdmin() {
    return (await this.prisma.weeklyMenuItem.findMany({ include: { category: true }, orderBy: [{ date: 'asc' }, { name: 'asc' }] })).map(mapItem);
  }
  async get(id: string) {
    const item = await this.prisma.weeklyMenuItem.findUnique({ where: { id }, include: { category: true } });
    return item ? mapItem(item) : null;
  }
  async create(input: CreateMenuItemInput) {
    return mapItem(await this.prisma.weeklyMenuItem.create({
      data: { ...input, cost: input.cost, date: new Date(`${input.date}T00:00:00.000Z`) },
      include: { category: true },
    }));
  }
  async update(id: string, input: UpdateMenuItemInput) {
    try {
      return mapItem(await this.prisma.weeklyMenuItem.update({
        where: { id }, data: { ...input, ...(input.date ? { date: new Date(`${input.date}T00:00:00.000Z`) } : {}) },
        include: { category: true },
      }));
    } catch (error) {
      if (hasPrismaErrorCode(error, 'P2025')) throw new NotFoundException('Menu item not found');
      throw error;
    }
  }
  async remove(id: string) {
    try { return mapItem(await this.prisma.weeklyMenuItem.update({ where: { id }, data: { available: false, deletedAt: new Date() }, include: { category: true } })); }
    catch (error) { if (hasPrismaErrorCode(error, 'P2025')) throw new NotFoundException('Menu item not found'); throw error; }
  }
  async listPublic(date?: string, categoryId?: string) {
    return (await this.prisma.weeklyMenuItem.findMany({
      where: { available: true, deletedAt: null, ...(date ? { date: new Date(`${date}T00:00:00.000Z`) } : {}), ...(categoryId ? { categoryId } : {}) },
      include: { category: true }, orderBy: [{ date: 'asc' }, { name: 'asc' }],
    })).map(mapItem);
  }
  async listCategories(activeOnly = false) {
    const rows = await this.prisma.menuCategory.findMany({ where: activeOnly ? { active: true } : undefined, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
    return rows.map((row: unknown) => menuCategorySchema.parse(row));
  }
  async createCategory(input: CreateMenuCategoryInput) {
    try { return menuCategorySchema.parse(await this.prisma.menuCategory.create({ data: input })); }
    catch (error) { if (hasPrismaErrorCode(error, 'P2002')) throw new ConflictException('Menu category name is already in use'); throw error; }
  }
  async updateCategory(id: string, input: UpdateMenuCategoryInput) {
    try { return menuCategorySchema.parse(await this.prisma.menuCategory.update({ where: { id }, data: input })); }
    catch (error) {
      if (hasPrismaErrorCode(error, 'P2002')) throw new ConflictException('Menu category name is already in use');
      if (hasPrismaErrorCode(error, 'P2025')) throw new NotFoundException('Menu category not found');
      throw error;
    }
  }
  async removeCategory(id: string) {
    try { return menuCategorySchema.parse(await this.prisma.menuCategory.update({ where: { id }, data: { active: false } })); }
    catch (error) { if (hasPrismaErrorCode(error, 'P2025')) throw new NotFoundException('Menu category not found'); throw error; }
  }
}
