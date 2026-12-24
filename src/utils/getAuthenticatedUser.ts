
import type { Request } from 'express';
import { UnauthorizedError } from '../errors/HttpError';

// Return the authenticated user or reject the request
export function getAuthenticatedUser(req: Request) {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  return req.user;
}
