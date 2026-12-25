
import { Router } from 'express';

import { UserRole } from '../../generated/prisma/client';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';

import { dashboardController } from './dashboard.controller';

// Step 1: Create dashboard router
const dashboardRouter = Router();

// Step 2: Require authentication
dashboardRouter.use(authenticate);

// Step 3: Protect seller dashboard
dashboardRouter.get(
  '/seller',
  authorize(UserRole.SELLER),
  dashboardController.getSellerDashboard,
);

// Step 4: Protect customer dashboard
dashboardRouter.get(
  '/customer',
  authorize(UserRole.CUSTOMER),
  dashboardController.getCustomerDashboard,
);

export { dashboardRouter };
