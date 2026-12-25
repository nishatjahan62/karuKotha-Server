
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { uploadProductImage } from '../../middleware/upload';
import * as productController from './product.controller';
import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  productQuerySchema,
} from './product.validate';

export const productRouter = Router();

// Public route: Get all active marketplace products.
productRouter.get(
  '/',
  validate({ query: productQuerySchema }),
  productController.getProducts,
);

// Protected route: Get only the logged-in seller's products.
// The seller ID comes from the authenticated token, not the request query.
productRouter.get(
  '/my-products',
  authenticate,
  authorize('SELLER'),
  validate({ query: productQuerySchema }),
  productController.getMyProducts,
);

// Public route: Get one active product.
productRouter.get(
  '/:id',
  validate({ params: productIdSchema }),
  productController.getProductById,
);

// Create a product.
productRouter.post(
  '/',
  authenticate,
  authorize('SELLER', 'ADMIN'),
  uploadProductImage.single('image'),
  validate({ body: createProductSchema }),
  productController.createProduct,
);

// Update a product.
productRouter.patch(
  '/:id',
  authenticate,
  authorize('SELLER', 'ADMIN'),
  uploadProductImage.single('image'),
  validate({
    params: productIdSchema,
    body: updateProductSchema,
  }),
  productController.updateProduct,
);

// Delete a product.
productRouter.delete(
  '/:id',
  authenticate,
  authorize('SELLER', 'ADMIN'),
  validate({ params: productIdSchema }),
  productController.deleteProduct,
);
