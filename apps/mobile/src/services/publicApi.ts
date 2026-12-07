import {
  menuCategorySchema,
  publicDiningTableSchema,
  publicBusinessSettingsSchema,
  publicMenuItemSchema,
  publicPendingTableOrderSchema,
  type MenuCategory,
  type PublicDiningTable,
  type PublicBusinessSettings,
  type PublicMenuItem,
  type PublicPendingTableOrder,
} from "@hojaverde/contracts";
import { getList, getParsed } from "./api";

export function getAvailableDishes(params?: {
  date?: string;
  categoryId?: string;
}): Promise<PublicMenuItem[]> {
  const query = new URLSearchParams();
  if (params?.date) query.set("date", params.date);
  if (params?.categoryId) query.set("categoryId", params.categoryId);
  const queryString = query.toString();
  const suffix = queryString ? `?${queryString}` : "";
  return getList(`/menu/public${suffix}`, publicMenuItemSchema);
}

export function getPublicDish(id: string): Promise<PublicMenuItem> {
  return getParsed(
    `/menu/public/${encodeURIComponent(id)}`,
    publicMenuItemSchema,
  );
}

export function getPublicCategories(): Promise<MenuCategory[]> {
  return getList("/menu/categories", menuCategorySchema);
}

export function getPublicBusiness(): Promise<PublicBusinessSettings> {
  return getParsed("/business/public", publicBusinessSettingsSchema);
}

export function getPublicDiningTables(): Promise<PublicDiningTable[]> {
  return getList("/tables/public", publicDiningTableSchema);
}

export function getPublicPendingTableOrders(): Promise<
  PublicPendingTableOrder[]
> {
  return getList("/orders/public/pending", publicPendingTableOrderSchema);
}
