import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/HttpError';
import { verifyAccessToken } from '../lib/jwt';

const BEARER_PREFIX = 'Bearer ';

// Reads the Bearer token from the Authorization header, verifies it with the
// shared jwt helper (no duplicate JWT logic here) and attaches { id, role }
// to req.user. Missing or invalid tokens become a 401 through errorHandler.
export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith(BEARER_PREFIX)) {
    next(new UnauthorizedError('Missing access token'));
    return;
  }

  const token = header.slice(BEARER_PREFIX.length);
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (error) {
    // verifyAccessToken throws UnauthorizedError → errorHandler answers 401
    next(error);
  }
}
