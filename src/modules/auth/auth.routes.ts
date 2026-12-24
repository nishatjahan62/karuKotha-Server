import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import {
  exchangeHandler,
  googleCallbackHandler,
  googleLinkHandler,
  googleSigninHandler,
  loginHandler,
  meHandler,
  registerHandler,
} from './auth.controller';
import { exchangeSchema, loginSchema, registerSchema } from './auth.validate';

export const authRouter = Router();

authRouter.post(
  '/register',
  validate({ body: registerSchema }),
  registerHandler,
);
authRouter.post('/login', validate({ body: loginSchema }), loginHandler);
authRouter.get('/me', authenticate, meHandler);
authRouter.get('/google', googleSigninHandler);
authRouter.get('/google/callback', googleCallbackHandler);
authRouter.post(
  '/exchange',
  validate({ body: exchangeSchema }),
  exchangeHandler,
);
authRouter.get('/google/link', authenticate, googleLinkHandler);
