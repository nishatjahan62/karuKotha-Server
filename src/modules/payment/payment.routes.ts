
import { Router } from 'express';

import { UserRole } from '../../generated/prisma/client';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';

import {
  createCheckout,
  getPayment,
  stripeWebhook,
} from './payment.controller';

import {
  checkoutSchema,
  orderPaymentParamsSchema,
} from './payment.validate';

const paymentRouter = Router();

// Stripe calls this endpoint without a customer JWT.
paymentRouter.post('/webhook', stripeWebhook);

// All routes below require an authenticated customer.
paymentRouter.use(authenticate);
paymentRouter.use(authorize(UserRole.CUSTOMER));

paymentRouter.post(
  '/checkout',
  validate({ body: checkoutSchema }),
  createCheckout,
);

paymentRouter.get(
  '/orders/:orderId',
  validate({ params: orderPaymentParamsSchema }),
  getPayment,
);

export { paymentRouter };
