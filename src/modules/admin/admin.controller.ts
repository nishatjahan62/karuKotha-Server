
import type { Request, Response } from 'express';

import { getAuthenticatedUser } from '../../utils/getAuthenticatedUser';
import { sendSuccess } from '../../utils/response';

import * as adminService from './admin.service';

import type {
  AdminOrderQuery,
  AdminProductQuery,
  AdminUserQuery,
  UpdateAdminUserRoleInput,
} from './admin.types';

// Get dashboard statistics.
export async function getDashboardStats(
  _req: Request,
  res: Response,
) {
  const stats = await adminService.getDashboardStats();

  return sendSuccess(
    res,
    stats,
    'Dashboard statistics fetched successfully',
  );
}

// Get users with filters and pagination.
export async function getUsers(req: Request, res: Response) {
  const result = await adminService.getUsers(
    req.query as unknown as AdminUserQuery,
  );

  return sendSuccess(res, result, 'Users fetched successfully');
}

// Get one user's details.
export async function getUserById(req: Request, res: Response) {
  const user = await adminService.getUserById(
    req.params.id as string,
  );

  return sendSuccess(res, user, 'User fetched successfully');
}

// Update a customer's or seller's role.
export async function updateUserRole(
  req: Request,
  res: Response,
) {
  const currentUser = getAuthenticatedUser(req);

  const user = await adminService.updateUserRole(
    req.params.id as string,
    req.body as UpdateAdminUserRoleInput,
    currentUser.id,
  );

  return sendSuccess(res, user, 'User role updated successfully');
}

// Get products for admin moderation.
export async function getAdminProducts(
  req: Request,
  res: Response,
) {
  const result = await adminService.getAdminProducts(
    req.query as unknown as AdminProductQuery,
  );

  return sendSuccess(res, result, 'Products fetched successfully');
}

// Update product visibility.
export async function updateProductStatus(
  req: Request,
  res: Response,
) {
  const product = await adminService.updateProductStatus(
    req.params.id as string,
    req.body.status,
  );

  return sendSuccess(
    res,
    product,
    'Product status updated successfully',
  );
}

// Get all orders for admin monitoring.
export async function getAdminOrders(
  req: Request,
  res: Response,
) {
  const result = await adminService.getAdminOrders(
    req.query as unknown as AdminOrderQuery,
  );

  return sendSuccess(res, result, 'Orders fetched successfully');
}

// Get one order's details.
export async function getAdminOrderById(
  req: Request,
  res: Response,
) {
  const order = await adminService.getAdminOrderById(
    req.params.id as string,
  );

  return sendSuccess(res, order, 'Order fetched successfully');
}
