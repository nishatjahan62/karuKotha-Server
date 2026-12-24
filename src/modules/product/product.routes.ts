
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

// Public routes
productRouter.get(
  '/',
  validate({ query: productQuerySchema }),
  productController.getProducts,
);

productRouter.get(
  '/:id',
  validate({ params: productIdSchema }),
  productController.getProductById,
);

// Protected routes
productRouter.post(
  '/',
  authenticate,
  authorize('SELLER', 'ADMIN'),
  uploadProductImage.single('image'),
  validate({ body: createProductSchema }),
  productController.createProduct,
);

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

productRouter.delete(
  '/:id',
  authenticate,
  authorize('SELLER', 'ADMIN'),
  validate({ params: productIdSchema }),
  productController.deleteProduct,
);
