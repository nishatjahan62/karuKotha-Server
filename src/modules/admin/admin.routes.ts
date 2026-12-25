
import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';

import * as adminController from './admin.controller';

import {
  adminIdSchema,
  adminOrderQuerySchema,
  adminProductQuerySchema,
  adminUserQuerySchema,
  updateAdminUserRoleSchema,
  updateProductStatusSchema,
} from './admin.validate';

export const adminRouter = Router();

// Protect every admin endpoint.
adminRouter.use(authenticate, authorize('ADMIN'));

// Dashboard.
adminRouter.get(
  '/dashboard',
  adminController.getDashboardStats,
);

// User management.
adminRouter.get(
  '/users',
  validate({ query: adminUserQuerySchema }),
  adminController.getUsers,
);

adminRouter.get(
  '/users/:id',
  validate({ params: adminIdSchema }),
  adminController.getUserById,
);

adminRouter.patch(
  '/users/:id/role',
  validate({
    params: adminIdSchema,
    body: updateAdminUserRoleSchema,
  }),
  adminController.updateUserRole,
);

// Product moderation.
adminRouter.get(
  '/products',
  validate({ query: adminProductQuerySchema }),
  adminController.getAdminProducts,
);

adminRouter.patch(
  '/products/:id/status',
  validate({
    params: adminIdSchema,
    body: updateProductStatusSchema,
  }),
  adminController.updateProductStatus,
);

// Order monitoring.
adminRouter.get(
  '/orders',
  validate({ query: adminOrderQuerySchema }),
  adminController.getAdminOrders,
);

adminRouter.get(
  '/orders/:id',
  validate({ params: adminIdSchema }),
  adminController.getAdminOrderById,
);
