import { z } from "zod";

export const orderStatusSchema = z.enum([
  "draft",
  "submitted",
  "in_progress",
  "ready",
  "served",
  "closed",
  "cancelled",
]);
export const orderItemStatusSchema = z.enum([
  "pending",
  "accepted",
  "preparing",
  "ready",
  "served",
  "cancelled",
]);
export const staffRoleSchema = z.enum(["waiter", "cook", "manager"]);

export const moneySchema = z.string().regex(/^\d{1,10}\.\d{2}$/);
export const quantitySchema = z
  .string()
  .regex(/^\d{1,6}\.\d{3}$/)
  .refine((value) => Number(value) > 0);
export const dateSchema = z.iso.date();
export const timestampSchema = z.iso.datetime();
export const idSchema = z.uuid();

export const menuItemSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(120),
  categoryId: idSchema.nullable(),
  categoryName: z.string().min(1).nullable(),
  imageUrl: z.url().nullable(),
  cost: moneySchema.nullable(),
  price: moneySchema,
  description: z.string().max(2000),
  available: z.boolean(),
  date: dateSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  deletedAt: timestampSchema.nullable(),
});

export const publicMenuItemSchema = menuItemSchema.pick({
  id: true,
  name: true,
  price: true,
  description: true,
  available: true,
  date: true,
  categoryId: true,
  categoryName: true,
  imageUrl: true,
});

export const menuCategorySchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(80),
  sortOrder: z.number().int(),
  active: z.boolean(),
});

export const createMenuCategorySchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    sortOrder: z.number().int().optional(),
    active: z.boolean().optional(),
  })
  .strict();

export const updateMenuCategorySchema = createMenuCategorySchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const createMenuItemSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    categoryId: idSchema.nullable().optional(),
    imageUrl: z.url().nullable().optional(),
    cost: moneySchema.nullable().optional(),
    price: moneySchema,
    description: z.string().trim().max(2000),
    available: z.boolean().optional(),
    date: dateSchema,
  })
  .strict();

export const updateMenuItemSchema = createMenuItemSchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const menuDateQuerySchema = z
  .object({
    date: dateSchema.optional(),
    categoryId: idSchema.optional(),
  })
  .strict();

export const staffSchema = z.object({
  id: idSchema,
  username: z.string().min(3).max(80),
  displayName: z.string().min(1),
  role: staffRoleSchema,
  active: z.boolean(),
});

export const loginInputSchema = z
  .object({
    username: z.string().trim().min(3).max(80),
    password: z.string().min(1).max(256),
  })
  .strict();

export const authSessionSchema = z.object({
  accessToken: z.string().min(1),
  tokenType: z.literal("Bearer"),
  expiresIn: z.number().int().positive(),
  user: staffSchema.omit({ username: true, active: true }),
});

export const createStaffInputSchema = z
  .object({
    username: z.string().trim().min(3).max(80),
    password: z.string().min(12).max(256),
    displayName: z.string().trim().min(1).max(120),
    role: staffRoleSchema,
  })
  .strict();

export const updateStaffInputSchema = z
  .object({
    password: z.string().min(12).max(256).optional(),
    displayName: z.string().trim().min(1).max(120).optional(),
    role: staffRoleSchema.optional(),
    active: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const publicBusinessSettingsSchema = z.object({
  name: z.string().min(1).nullable(),
  welcomeMessage: z.string().nullable(),
  history: z.string().nullable(),
  philosophy: z.string().nullable(),
  address: z.string().nullable(),
  locationUrl: z.url().nullable(),
  openingHours: z.string().nullable(),
  whatsappUrl: z.url().nullable(),
  instagramUrl: z.url().nullable(),
  facebookUrl: z.url().nullable(),
  tiktokUrl: z.url().nullable(),
});

export const updateBusinessSettingsSchema = publicBusinessSettingsSchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const diningTableSchema = z.object({
  id: idSchema,
  code: z.string().min(1),
  zoneId: idSchema.nullable(),
  capacity: z.number().int().positive().nullable(),
  deletedAt: timestampSchema.nullable(),
});

export const publicDiningTableSchema = diningTableSchema.pick({
  id: true,
  code: true,
});

export const diningZoneSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  deletedAt: timestampSchema.nullable(),
});

export const orderItemSchema = z.object({
  id: idSchema,
  orderId: idSchema,
  menuItemId: idSchema.nullable(),
  itemNameSnapshot: z.string().min(1).max(120),
  unitPriceSnapshot: moneySchema,
  quantity: quantitySchema,
  roundNo: z.number().int().positive(),
  prepStation: z.string().nullable(),
  status: orderItemStatusSchema,
  specialInstructions: z.string().nullable(),
  version: z.number().int().positive(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
});

export const orderSchema = z.object({
  id: idSchema,
  orderNo: z.string().regex(/^\d+$/),
  tableId: idSchema.nullable(),
  waiterId: idSchema.nullable(),
  status: orderStatusSchema,
  version: z.number().int().positive(),
  idempotencyKey: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  submittedAt: timestampSchema.nullable(),
  closedAt: timestampSchema.nullable(),
  subtotal: moneySchema,
  totalOverride: moneySchema.nullable(),
  items: z.array(orderItemSchema),
});

export const publicPendingTableOrderSchema = z.object({
  tableId: idSchema,
  orderNo: z.string().regex(/^\d+$/),
  createdAt: timestampSchema,
  items: z
    .array(
      z.object({
        id: idSchema,
        itemNameSnapshot: z.string().min(1).max(120),
        quantity: quantitySchema,
        specialInstructions: z.string().nullable(),
      }),
    )
    .min(1),
});

export const orderEventSchema = z.object({
  id: z.string().regex(/^\d+$/),
  orderId: idSchema,
  orderItemId: idSchema.nullable(),
  actorId: idSchema.nullable(),
  eventType: z.string().min(1),
  fromStatus: z.string().nullable(),
  toStatus: z.string().nullable(),
  reason: z.string().nullable(),
  occurredAt: timestampSchema,
  metadata: z.record(z.string(), z.unknown()),
});

export const createOrderSchema = z
  .object({
    tableId: idSchema.nullable().optional(),
    notes: z.string().nullable().optional(),
    idempotencyKey: z.string().min(1).max(200).optional(),
    items: z
      .array(
        z
          .object({
            menuItemId: idSchema,
            quantity: quantitySchema,
            roundNo: z.number().int().positive().optional(),
            prepStation: z.string().nullable().optional(),
            specialInstructions: z.string().max(500).nullable().optional(),
          })
          .strict(),
      )
      .min(1),
  })
  .strict();

export const createPublicOrderSchema = createOrderSchema.extend({
  tableId: idSchema,
});

export const transitionOrderItemSchema = z
  .object({
    status: orderItemStatusSchema,
    expectedVersion: z.number().int().positive(),
    reason: z.string().max(500).optional(),
  })
  .strict();

export const updateOrderTotalSchema = z
  .object({
    total: moneySchema,
    expectedVersion: z.number().int().positive(),
  })
  .strict();

export const orderStatusQuerySchema = z
  .object({ status: orderStatusSchema.optional() })
  .strict();

export type MenuItem = z.infer<typeof menuItemSchema>;
export type PublicMenuItem = z.infer<typeof publicMenuItemSchema>;
export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
export type MenuDateQuery = z.infer<typeof menuDateQuerySchema>;
export type MenuCategory = z.infer<typeof menuCategorySchema>;
export type CreateMenuCategoryInput = z.infer<typeof createMenuCategorySchema>;
export type UpdateMenuCategoryInput = z.infer<typeof updateMenuCategorySchema>;
export type Staff = z.infer<typeof staffSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type AuthSession = z.infer<typeof authSessionSchema>;
export type CreateStaffInput = z.infer<typeof createStaffInputSchema>;
export type UpdateStaffInput = z.infer<typeof updateStaffInputSchema>;
export type PublicBusinessSettings = z.infer<
  typeof publicBusinessSettingsSchema
>;
export type UpdateBusinessSettingsInput = z.infer<
  typeof updateBusinessSettingsSchema
>;
export type DiningTable = z.infer<typeof diningTableSchema>;
export type PublicDiningTable = z.infer<typeof publicDiningTableSchema>;
export type DiningZone = z.infer<typeof diningZoneSchema>;
export type OrderItemStatus = z.infer<typeof orderItemStatusSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type Order = z.infer<typeof orderSchema>;
export type PublicPendingTableOrder = z.infer<
  typeof publicPendingTableOrderSchema
>;
export type OrderEvent = z.infer<typeof orderEventSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CreatePublicOrderInput = z.infer<typeof createPublicOrderSchema>;
export type TransitionOrderItemInput = z.infer<
  typeof transitionOrderItemSchema
>;
export type UpdateOrderTotalInput = z.infer<typeof updateOrderTotalSchema>;
export type OrderStatusQuery = z.infer<typeof orderStatusQuerySchema>;
