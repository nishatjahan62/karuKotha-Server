import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import {
  createCategoryHandler,
  deleteCategoryHandler,
  getCategoriesHandler,
  getCategoryHandler,
  updateCategoryHandler,
} from './category.controller';
import {
  categoryIdSchema,
  categoryQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from './category.validate';

export const categoryRouter = Router();

// Public category endpoints.
categoryRouter.get(
  '/',
  validate({ query: categoryQuerySchema }),
  getCategoriesHandler,
);

categoryRouter.get(
  '/:id',
  validate({ params: categoryIdSchema }),
  getCategoryHandler,
);

// Only admins can manage categories.
categoryRouter.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate({ body: createCategorySchema }),
  createCategoryHandler,
);

categoryRouter.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate({
    params: categoryIdSchema,
    body: updateCategorySchema,
  }),
  updateCategoryHandler,
);

categoryRouter.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate({ params: categoryIdSchema }),
  deleteCategoryHandler,
);