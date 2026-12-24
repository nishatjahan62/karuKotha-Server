import type { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import * as categoryService from './category.service';
import type { CategoryQuery } from './category.types';

export async function getCategoriesHandler(
  req: Request,
  res: Response,
) {
  const result = await categoryService.getCategories(
    req.query as unknown as CategoryQuery,
  );

  return sendSuccess(res, result, 'Categories retrieved successfully');
}

export async function getCategoryHandler(
  req: Request<{ id: string }>,
  res: Response,
) {
  const category = await categoryService.getCategoryById(req.params.id);

  return sendSuccess(res, category, 'Category retrieved successfully');
}

export async function createCategoryHandler(
  req: Request,
  res: Response,
) {
  const category = await categoryService.createCategory(req.body);

  return sendSuccess(res, category, 'Category created successfully', 201);
}

export async function updateCategoryHandler(
  req: Request<{ id: string }>,
  res: Response,
) {
  const category = await categoryService.updateCategory(
    req.params.id,
    req.body,
  );

  return sendSuccess(res, category, 'Category updated successfully');
}

export async function deleteCategoryHandler(
  req: Request<{ id: string }>,
  res: Response,
) {
  const result = await categoryService.deleteCategory(req.params.id);

  return sendSuccess(res, result, 'Category deleted successfully');
}