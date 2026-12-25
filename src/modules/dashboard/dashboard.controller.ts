
import type { Request, Response } from 'express';

import { dashboardService } from './dashboard.service';
import { getAuthenticatedUser } from '../../utils/getAuthenticatedUser';

// Step 1: Get seller dashboard data
async function getSellerDashboard(req: Request, res: Response) {
  // Step 2: Get the authenticated seller
  const user = getAuthenticatedUser(req);

  // Step 3: Fetch dashboard statistics
  const data = await dashboardService.getSellerDashboard(user);

  // Step 4: Send the response
  return res.status(200).json({
    success: true,
    message: 'Seller dashboard fetched successfully',
    data,
  });
}

// Step 5: Get customer dashboard data
async function getCustomerDashboard(req: Request, res: Response) {
  // Step 6: Get the authenticated customer
  const user = getAuthenticatedUser(req);

  // Step 7: Fetch dashboard statistics
  const data = await dashboardService.getCustomerDashboard(user);

  // Step 8: Send the response
  return res.status(200).json({
    success: true,
    message: 'Customer dashboard fetched successfully',
    data,
  });
}

// Step 9: Export controllers
export const dashboardController = {
  getSellerDashboard,
  getCustomerDashboard,
};
