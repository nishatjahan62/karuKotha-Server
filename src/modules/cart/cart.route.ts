import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import * as cartController from './cart.controller';
import {
  addCartItemSchema,
  cartItemIdSchema,
  updateCartItemSchema,
} from './cart.validate';

export const cartRouter = Router();

// All cart routes require an authenticated customer.
cartRouter.use(authenticate, authorize('CUSTOMER'));

// Get customer's cart.
cartRouter.get('/', cartController.getCart);

// Add product to cart.
cartRouter.post(
  '/items',
  validate({ body: addCartItemSchema }),
  cartController.addCartItem,
);

// Update cart item quantity.
cartRouter.patch(
  '/items/:itemId',
  validate({
    params: cartItemIdSchema,
    body: updateCartItemSchema,
  }),
  cartController.updateCartItem,
);

// Remove one cart item.
cartRouter.delete(
  '/items/:itemId',
  validate({ params: cartItemIdSchema }),
  cartController.removeCartItem,
);

// Clear all cart items.
cartRouter.delete('/', cartController.clearCart);