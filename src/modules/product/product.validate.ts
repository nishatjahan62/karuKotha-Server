
import { z } from 'zod';

const productStatusSchema = z.enum(['ACTIVE', 'INACTIVE']);
const productSortSchema = z.enum([
  'newest',
  'price_asc',
  'price_desc',
]);

// Validate product specifications as a flexible JSON object.
const specificationsSchema = z.record(
  z.string(),
  z.unknown(),
);

export const createProductSchema = z.object({
  name: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  price: z.coerce.number().positive(),
  stock: z.coerce.number().int().min(0).default(0),
  categoryId: z.string().min(1),
  status: productStatusSchema.optional(),
  specifications: specificationsSchema.optional(),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  price: z.coerce.number().positive().optional(),
  stock: z.coerce.number().int().min(0).optional(),
  categoryId: z.string().min(1).optional(),
  status: productStatusSchema.optional(),
  specifications: specificationsSchema.optional(),
});

export const productIdSchema = z.object({
  id: z.string().min(1),
});

export const productQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().optional(),
    categoryId: z.string().optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    sort: productSortSchema.default('newest'),
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    {
      message: 'Minimum price cannot exceed maximum price',
      path: ['minPrice'],
    },
  );
