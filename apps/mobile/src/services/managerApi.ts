import {
  createMenuCategorySchema,
  createMenuItemSchema,
  createStaffInputSchema,
  diningTableSchema,
  menuCategorySchema,
  menuItemSchema,
  publicBusinessSettingsSchema,
  staffSchema,
  updateBusinessSettingsSchema,
  updateMenuCategorySchema,
  updateMenuItemSchema,
  updateStaffInputSchema,
  type CreateMenuCategoryInput,
  type CreateMenuItemInput,
  type CreateStaffInput,
  type DiningTable,
  type MenuCategory,
  type MenuItem,
  type PublicBusinessSettings,
  type Staff,
  type UpdateBusinessSettingsInput,
  type UpdateMenuCategoryInput,
  type UpdateMenuItemInput,
  type UpdateStaffInput,
} from "@hojaverde/contracts";
import {
  deleteParsed,
  getList,
  patchParsed,
  postParsed,
} from "./api";

export function getAdminMenu(token: string): Promise<MenuItem[]> {
  return getList("/menu/admin", menuItemSchema, token);
}

export function createMenuItem(
  token: string,
  input: CreateMenuItemInput,
): Promise<MenuItem> {
  return postParsed(
    "/menu/admin",
    createMenuItemSchema.parse(input),
    menuItemSchema,
    token,
  );
}

export function updateMenuItem(
  token: string,
  id: string,
  input: UpdateMenuItemInput,
): Promise<MenuItem> {
  return patchParsed(
    `/menu/admin/${encodeURIComponent(id)}`,
    updateMenuItemSchema.parse(input),
    menuItemSchema,
    token,
  );
}

export function deleteMenuItem(
  token: string,
  id: string,
): Promise<MenuItem | null> {
  return deleteParsed(
    `/menu/admin/${encodeURIComponent(id)}`,
    menuItemSchema,
    token,
  );
}

export function getAdminCategories(token: string): Promise<MenuCategory[]> {
  return getList("/menu/admin/categories", menuCategorySchema, token);
}

export function createMenuCategory(
  token: string,
  input: CreateMenuCategoryInput,
): Promise<MenuCategory> {
  return postParsed(
    "/menu/admin/categories",
    createMenuCategorySchema.parse(input),
    menuCategorySchema,
    token,
  );
}

export function updateMenuCategory(
  token: string,
  id: string,
  input: UpdateMenuCategoryInput,
): Promise<MenuCategory> {
  return patchParsed(
    `/menu/admin/categories/${encodeURIComponent(id)}`,
    updateMenuCategorySchema.parse(input),
    menuCategorySchema,
    token,
  );
}

export function deleteMenuCategory(
  token: string,
  id: string,
): Promise<MenuCategory | null> {
  return deleteParsed(
    `/menu/admin/categories/${encodeURIComponent(id)}`,
    menuCategorySchema,
    token,
  );
}

export function updateBusinessSettings(
  token: string,
  input: UpdateBusinessSettingsInput,
): Promise<PublicBusinessSettings> {
  return patchParsed(
    "/business/admin",
    updateBusinessSettingsSchema.parse(input),
    publicBusinessSettingsSchema,
    token,
  );
}

export function getStaff(token: string): Promise<Staff[]> {
  return getList("/staff", staffSchema, token);
}

export function createStaff(
  token: string,
  input: CreateStaffInput,
): Promise<Staff> {
  return postParsed(
    "/staff",
    createStaffInputSchema.parse(input),
    staffSchema,
    token,
  );
}

export function updateStaff(
  token: string,
  id: string,
  input: UpdateStaffInput,
): Promise<Staff> {
  return patchParsed(
    `/staff/${encodeURIComponent(id)}`,
    updateStaffInputSchema.parse(input),
    staffSchema,
    token,
  );
}

export function getTables(token: string): Promise<DiningTable[]> {
  return getList("/tables", diningTableSchema, token);
}
