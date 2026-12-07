import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  menuCategorySchema,
  menuItemSchema,
  publicMenuItemSchema,
  type CreateMenuCategoryInput,
  type CreateMenuItemInput,
  type MenuDateQuery,
  type UpdateMenuCategoryInput,
  type UpdateMenuItemInput,
} from '@hojaverde/contracts';
import { MENU_REPOSITORY, type MenuRepository } from './menu.repository.js';

@Injectable()
export class MenuService {
  constructor(@Inject(MENU_REPOSITORY) private readonly repository: MenuRepository) {}
  async listAdmin() { return (await this.repository.listAdmin()).map((item) => menuItemSchema.parse(item)); }
  async getAdmin(id: string) {
    const item = await this.repository.get(id);
    if (!item) throw new NotFoundException('Menu item not found');
    return menuItemSchema.parse(item);
  }
  async create(input: CreateMenuItemInput) { return menuItemSchema.parse(await this.repository.create(input)); }
  async update(id: string, input: UpdateMenuItemInput) {
    if ((await this.getAdmin(id)).deletedAt !== null) throw new NotFoundException('Menu item not found');
    return menuItemSchema.parse(await this.repository.update(id, input));
  }
  async remove(id: string) {
    await this.getAdmin(id);
    return menuItemSchema.parse(await this.repository.remove(id));
  }
  async listPublic(query: MenuDateQuery = {}) {
    return (await this.repository.listPublic(query.date, query.categoryId)).map((item) =>
      publicMenuItemSchema.parse(item),
    );
  }
  async getPublic(id: string) {
    const item = (await this.repository.listPublic()).find((entry) => entry.id === id);
    if (!item) throw new NotFoundException('Menu item not found');
    return publicMenuItemSchema.parse(item);
  }
  async listCategories(activeOnly = false) {
    return (await this.repository.listCategories(activeOnly)).map((category) => menuCategorySchema.parse(category));
  }
  async createCategory(input: CreateMenuCategoryInput) {
    return menuCategorySchema.parse(await this.repository.createCategory(input));
  }
  async updateCategory(id: string, input: UpdateMenuCategoryInput) {
    return menuCategorySchema.parse(await this.repository.updateCategory(id, input));
  }
  async removeCategory(id: string) {
    return menuCategorySchema.parse(await this.repository.removeCategory(id));
  }
}
