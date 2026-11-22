import { z } from 'zod';

const moneySchema = z
  .number()
  .finite()
  .nonnegative()
  .max(9_999_999_999.99)
  .refine((value) => Number(value.toFixed(2)) === value, {
    message: 'Amount must have at most two decimal places',
  });

const dateSchema = z.iso.date();

export const createMenuItemSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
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
    message: 'At least one field must be provided',
  });

export const menuDateQuerySchema = z
  .object({ date: dateSchema.optional() })
  .strict();

export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
export type MenuDateQuery = z.infer<typeof menuDateQuerySchema>;
