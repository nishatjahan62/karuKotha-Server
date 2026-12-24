
import { z } from 'zod';
import { checkoutSchema } from './payment.validate';

export type CheckoutInput = z.infer<typeof checkoutSchema>;
