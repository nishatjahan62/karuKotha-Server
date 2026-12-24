import type { UserRole } from '../../generated/prisma/client';

// Safe profile shape — password/hash never leaves the service layer
export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

// nonce travels two ways: HttpOnly cookie (browser) + signed state (Google)
export type StartFlowInput = { mode: 'signin' } | { mode: 'link'; sub: string };

export interface CallbackParams {
  code?: string;
  state?: string;
  googleError?: string;
  nonce?: string;
}

export interface GoogleLinkTicketInput {
  userId: string;
}