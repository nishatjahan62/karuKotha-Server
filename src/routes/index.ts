
import { Router } from 'express';
import { authRouter } from '../modules/auth/auth.routes';
import { categoryRouter } from '../modules/category/category.routes';
import { productRouter } from '../modules/product/product.routes';
import { healthRouter } from './health';

export const rootRouter = Router();

rootRouter.use('/health', healthRouter);
rootRouter.use('/auth', authRouter);
rootRouter.use('/categories', categoryRouter);
rootRouter.use('/products', productRouter);
