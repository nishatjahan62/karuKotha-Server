import { z } from 'zod';
import {
  createOrderSchema,
  orderIdSchema,
  orderQuerySchema,
  updateOrderStatusSchema,
} from './order.validate';

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderIdInput = z.infer<typeof orderIdSchema>;
export type OrderQuery = z.infer<typeof orderQuerySchema>;
export type UpdateOrderStatusInput = z.infer<
  typeof updateOrderStatusSchema
>;