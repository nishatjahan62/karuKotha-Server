
import type { z } from 'zod';
import type {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
} from './product.validate';

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQuery = z.infer<typeof productQuerySchema>;
