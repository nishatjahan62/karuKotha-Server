import { z } from 'zod';

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive().max(100),
      }),
    )
    .min(1)
    .max(20)
    .refine(
      (items) =>
        new Set(items.map((item) => item.productId)).size === items.length,
      'Duplicate products are not allowed',
    ),
});

export const orderIdSchema = z.object({
  id: z.string().min(1),
});

export const orderQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['SHIPPED', 'DELIVERED']),
});