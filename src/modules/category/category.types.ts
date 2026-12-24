import type { z } from 'zod';
import type {
  categoryQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from './category.validate';

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryQuery = z.infer<typeof categoryQuerySchema>;