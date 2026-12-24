
import { z } from 'zod';

export const checkoutSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
});

export const orderPaymentParamsSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
});
