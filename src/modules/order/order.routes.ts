import { Router } from 'express';
import { UserRole } from '../../generated/prisma/client';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import {
  cancelOrderController,
  createOrderController,
  getMyOrdersController,
  getOrderByIdController,
  getSellerOrdersController,
  updateOrderStatusController,
} from './order.controller';
import {
  createOrderSchema,
  orderIdSchema,
  orderQuerySchema,
  updateOrderStatusSchema,
} from './order.validate';

const orderRouter = Router();

// All order routes require authentication.
orderRouter.use(authenticate);

// Customer routes
orderRouter.post(
  '/',
  authorize(UserRole.CUSTOMER),
  validate({ body: createOrderSchema }),
  createOrderController,
);

orderRouter.get(
  '/my-orders',
  authorize(UserRole.CUSTOMER),
  validate({ query: orderQuerySchema }),
  getMyOrdersController,
);

orderRouter.patch(
  '/:id/cancel',
  authorize(UserRole.CUSTOMER),
  validate({ params: orderIdSchema }),
  cancelOrderController,
);

// Seller routes
orderRouter.get(
  '/seller-orders',
  authorize(UserRole.SELLER),
  validate({ query: orderQuerySchema }),
  getSellerOrdersController,
);

orderRouter.patch(
  '/:id/status',
  authorize(UserRole.SELLER),
  validate({
    params: orderIdSchema,
    body: updateOrderStatusSchema,
  }),
  updateOrderStatusController,
);

// Shared customer/seller route
orderRouter.get(
  '/:id',
  validate({ params: orderIdSchema }),
  getOrderByIdController,
);

export { orderRouter };