import { z } from 'zod';
export declare const createMenuItemSchema: z.ZodObject<{
    name: z.ZodString;
    cost: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    price: z.ZodNumber;
    description: z.ZodString;
    available: z.ZodOptional<z.ZodBoolean>;
    date: z.ZodISODate;
}, z.core.$strict>;
export declare const updateMenuItemSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    cost: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodNumber>>>;
    price: z.ZodOptional<z.ZodNumber>;
    description: z.ZodOptional<z.ZodString>;
    available: z.ZodOptional<z.ZodOptional<z.ZodBoolean>>;
    date: z.ZodOptional<z.ZodISODate>;
}, z.core.$strict>;
export declare const menuDateQuerySchema: z.ZodObject<{
    date: z.ZodOptional<z.ZodISODate>;
}, z.core.$strict>;
export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
export type MenuDateQuery = z.infer<typeof menuDateQuerySchema>;
