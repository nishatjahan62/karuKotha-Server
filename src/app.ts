
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { rootRouter } from './routes';

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));

// Stripe webhook must receive the original raw request body.
app.use(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
);

// Parse JSON bodies for all other API routes.
app.use(express.json());

app.use('/api', rootRouter);

app.use(notFoundHandler);
app.use(errorHandler);
