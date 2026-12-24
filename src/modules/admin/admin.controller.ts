
import type { Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';

import * as adminService from './admin.service';

import type {
  AdminOrderQuery,
  AdminProductQuery,
  AdminUserQuery,
} from './admin.types';

// Dashboard statistics.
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

// User management.
export async function getUsers(req: Request, res: Response) {
  const result = await adminService.getUsers(
    req.query as unknown as AdminUserQuery,
  );

  return sendSuccess(res, result, 'Users fetched successfully');
}

export async function getUserById(req: Request, res: Response) {
  const user = await adminService.getUserById(
    req.params.id as string,
  );

  return sendSuccess(res, user, 'User fetched successfully');
}

// Product moderation.
export async function getAdminProducts(
  req: Request,
  res: Response,
) {
  const result = await adminService.getAdminProducts(
    req.query as unknown as AdminProductQuery,
  );

  return sendSuccess(res, result, 'Products fetched successfully');
}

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

// Order monitoring.
export async function getAdminOrders(
  req: Request,
  res: Response,
) {
  const result = await adminService.getAdminOrders(
    req.query as unknown as AdminOrderQuery,
  );

  return sendSuccess(res, result, 'Orders fetched successfully');
}

export async function getAdminOrderById(
  req: Request,
  res: Response,
) {
  const order = await adminService.getAdminOrderById(
    req.params.id as string,
  );

  return sendSuccess(res, order, 'Order fetched successfully');
}