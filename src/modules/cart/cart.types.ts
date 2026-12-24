import type { z } from 'zod';
import type {
  addCartItemSchema,
  updateCartItemSchema,
} from './cart.validate';

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;