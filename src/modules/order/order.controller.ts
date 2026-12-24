
import type { Request, Response } from 'express';
import { BadRequestError } from '../../errors/HttpError';
import { sendSuccess } from '../../utils/response';
import { getAuthenticatedUser } from '../../utils/getAuthenticatedUser';
import {
  cancelOrder,
  createOrder,
  getMyOrders,
  getOrderById,
  getSellerOrders,
  updateOrderStatus,
} from './order.service';
import type {
  CreateOrderInput,
  OrderQuery,
  UpdateOrderStatusInput,
} from './order.types';

// Safely extract the order ID from route params.
function getOrderId(req: Request): string {
  const id = req.params.id;

  if (typeof id !== 'string') {
    throw new BadRequestError('Invalid order ID');
  }

  return id;
}

export async function createOrderController(
  req: Request,
  res: Response,
) {
  const user = getAuthenticatedUser(req);
  const order = await createOrder(user, req.body as CreateOrderInput);

  return sendSuccess(res, order, 'Order created successfully', 201);
}

export async function getMyOrdersController(
  req: Request,
  res: Response,
) {
  const user = getAuthenticatedUser(req);

  const result = await getMyOrders(
    user,
    req.query as unknown as OrderQuery,
  );

  return sendSuccess(res, result, 'Orders retrieved successfully');
}

export async function getSellerOrdersController(
  req: Request,
  res: Response,
) {
  const user = getAuthenticatedUser(req);

  const result = await getSellerOrders(
    user,
    req.query as unknown as OrderQuery,
  );

  return sendSuccess(res, result, 'Seller orders retrieved successfully');
}

export async function getOrderByIdController(
  req: Request,
  res: Response,
) {
  const user = getAuthenticatedUser(req);
  const order = await getOrderById(user, getOrderId(req));

  return sendSuccess(res, order, 'Order retrieved successfully');
}

export async function cancelOrderController(
  req: Request,
  res: Response,
) {
  const user = getAuthenticatedUser(req);
  const order = await cancelOrder(user, getOrderId(req));

  return sendSuccess(res, order, 'Order cancelled successfully');
}

export async function updateOrderStatusController(
  req: Request,
  res: Response,
) {
  const user = getAuthenticatedUser(req);

  const order = await updateOrderStatus(
    user,
    getOrderId(req),
    req.body as UpdateOrderStatusInput,
  );

  return sendSuccess(res, order, 'Order status updated successfully');
}
