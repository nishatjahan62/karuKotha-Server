import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { getAuthenticatedUser } from '../../utils/getAuthenticatedUser';
import * as cartService from './cart.service';
import type {
  AddCartItemInput,
  UpdateCartItemInput,
} from './cart.types';

// Get the authenticated customer's cart.
export async function getCart(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const cart = await cartService.getCart(user.id);

  return sendSuccess(res, cart, 'Cart fetched successfully');
}

// Add a product to the cart.
export async function addCartItem(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const cart = await cartService.addCartItem(
    user.id,
    req.body as AddCartItemInput,
  );

  return sendSuccess(res, cart, 'Product added to cart', 201);
}

// Update cart item quantity.
export async function updateCartItem(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const cart = await cartService.updateCartItem(
    user.id,
    req.params.itemId as string,
    req.body as UpdateCartItemInput,
  );

  return sendSuccess(res, cart, 'Cart updated successfully');
}

// Remove one cart item.
export async function removeCartItem(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const result = await cartService.removeCartItem(
    user.id,
    req.params.itemId as string,
  );

  return sendSuccess(res, result, 'Cart item removed successfully');
}

// Clear the customer's cart.
export async function clearCart(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const result = await cartService.clearCart(user.id);

  return sendSuccess(res, result, 'Cart cleared successfully');
}