
import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { getAuthenticatedUser } from '../../utils/getAuthenticatedUser';
import * as productService from './product.service';
import type {
  CreateProductInput,
  ProductQuery,
  UpdateProductInput,
} from './product.types';

// Get public products using query filters.
export async function getProducts(req: Request, res: Response) {
  const result = await productService.getProducts(
    req.query as unknown as ProductQuery,
  );

  return sendSuccess(res, result, 'Products fetched successfully');
}

// Get only the authenticated seller's products.
export async function getMyProducts(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const result = await productService.getSellerProducts(
    user.id,
    req.query as unknown as ProductQuery,
  );

  return sendSuccess(res, result, 'Your products fetched successfully');
}

// Get a single product by ID.
export async function getProductById(req: Request, res: Response) {
  const product = await productService.getProductById(
    req.params.id as string,
  );

  return sendSuccess(res, product, 'Product fetched successfully');
}

// Create a product for the authenticated seller.
export async function createProduct(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const product = await productService.createProduct(
    user.id,
    req.body as CreateProductInput,
    req.file,
  );

  return sendSuccess(res, product, 'Product created successfully', 201);
}

// Update product details or its image.
export async function updateProduct(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const product = await productService.updateProduct(
    req.params.id as string,
    user.id,
    user.role,
    req.body as UpdateProductInput,
    req.file,
  );

  return sendSuccess(res, product, 'Product updated successfully');
}

// Delete a product owned by the seller or managed by admin.
export async function deleteProduct(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const result = await productService.deleteProduct(
    req.params.id as string,
    user.id,
    user.role,
  );

  return sendSuccess(res, result, 'Product deleted successfully');
}
