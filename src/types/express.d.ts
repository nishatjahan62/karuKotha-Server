import type { UserRole } from '../generated/prisma/client';

declare global {
  namespace Express {
    interface Request {
      // Attached by the authenticate middleware once the access token is
      // verified; undefined on routes that do not require login
      user?: { id: string; role: UserRole };
    }
  }
}

export {};
