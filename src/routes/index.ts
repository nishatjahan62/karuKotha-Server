
import { Router } from 'express';

import { authRouter } from '../modules/auth/auth.routes';
import { categoryRouter } from '../modules/category/category.routes';
import { productRouter } from '../modules/product/product.routes';
import { orderRouter } from '../modules/order/order.routes';
import { paymentRouter } from '../modules/payment/payment.routes';
import { adminRouter } from '../modules/admin/admin.routes';
import { cartRouter } from '../modules/cart/cart.route';
import { dashboardRouter } from '../modules/dashboard/dashboard.routes';

import { healthRouter } from './health';

const rootRouter = Router();

rootRouter.use('/health', healthRouter);
rootRouter.use('/auth', authRouter);
rootRouter.use('/categories', categoryRouter);
rootRouter.use('/products', productRouter);
rootRouter.use('/orders', orderRouter);
rootRouter.use('/payments', paymentRouter);
rootRouter.use('/admin', adminRouter);
rootRouter.use('/cart', cartRouter);
rootRouter.use('/dashboard', dashboardRouter);

export { rootRouter };