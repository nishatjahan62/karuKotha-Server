import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../generated/prisma/client';
import { ForbiddenError, UnauthorizedError } from '../errors/HttpError';

// Role gate that runs after authenticate:
//   no user at all        → 401 (not logged in)
//   user with wrong role  → 403 (logged in, but not allowed)
// Usage: authorize('SELLER', 'ADMIN') or authorize('ADMIN')
export function authorize(
  ...allowedRoles: UserRole[]
): (req: Request, _res: Response, next: NextFunction) => void {
  return (req, _res, next) => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient role'));
      return;
    }
    next();
  };
}
