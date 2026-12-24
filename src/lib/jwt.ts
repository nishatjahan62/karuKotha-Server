import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { GOOGLE_STATE_TTL_SECONDS } from '../constants/auth';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors/HttpError';
import { UserRole } from '../generated/prisma/client';

// Payload carried inside every access token — sub = user id, role = user role
export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

// Minimal user shape the token needs (callers are not tied to the Prisma model)
export interface AccessTokenUser {
  id: string;
  role: UserRole;
}

// Rejects any string that is not one of the real Prisma UserRole values, so
// a token with a made-up role can never reach the authorize middleware
function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === 'string' &&
    Object.values(UserRole).includes(value as UserRole)
  );
}

// Signs a short-lived access token (HS256 only)
export function signAccessToken(user: AccessTokenUser): string {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: user.id, // becomes the `sub` claim
    // env already validated the number + s/m/h/d format; jsonwebtoken's
    // type wants its own branded string type, hence the cast
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

// Verifies an access token. State tokens carry a `purpose` claim and access
// tokens never do, so the two token kinds cannot be swapped for each other.
// The role must be a real UserRole value. Every failure returns the same
// 401 message so callers cannot tell an expired token from a malformed one.
export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    if (
      typeof decoded === 'string' ||
      decoded.purpose !== undefined ||
      typeof decoded.sub !== 'string' ||
      !isUserRole(decoded.role)
    ) {
      throw new UnauthorizedError('Invalid access token');
    }
    return { sub: decoded.sub, role: decoded.role };
  } catch (error) {
    if (error instanceof UnauthorizedError) throw error;
    throw new UnauthorizedError('Invalid access token');
  }
}

// Which Google OAuth flow started the request:
// 'signin' = visitor signing in with Google, 'link' = logged-in user
// connecting Google to their existing account
export type GoogleStateMode = 'signin' | 'link';

// purpose claim is what keeps state tokens from being accepted as access tokens
export interface GoogleStatePayload {
  purpose: 'google_state';
  mode: GoogleStateMode;
  nonce: string;
  // Only 'link' mode carries the signed-in user's id — 'signin' must never
  // have a sub, so an attacker cannot smuggle a user id into the signin flow
  sub?: string;
}

// The signed-in user's id is required for 'link' mode and impossible for
// 'signin' mode thanks to this discriminated union
export type GoogleStateInput =
  | { mode: 'signin'; nonce: string }
  | { mode: 'link'; nonce: string; sub: string };

// Nonce protection contract (cookie handling lives in the Auth routes step):
// 1. generate a nonce here when the OAuth flow starts
// 2. store it in a Secure, HttpOnly, SameSite cookie
// 3. include it in the signed state sent to Google
// 4. on callback, compare the cookie value with the state's nonce
// 5. reject if either is missing or they differ
// 6. clear the cookie after the callback finishes
// randomBytes is cryptographically secure — predictable nonces defeat the point
export function generateNonce(): string {
  return randomBytes(16).toString('hex');
}

// Signs the state token that travels through Google's redirect (short-lived
// by design — jwt.verify enforces the exp claim on the way back)
export function signGoogleState(input: GoogleStateInput): string {
  const payload: GoogleStatePayload = {
    purpose: 'google_state',
    mode: input.mode,
    nonce: input.nonce,
    // spread adds `sub` only for link mode; signin state has no sub at all
    ...(input.mode === 'link' ? { sub: input.sub } : {}),
  };
  return jwt.sign(payload, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: GOOGLE_STATE_TTL_SECONDS,
  });
}

// Verifies signature, expiration, purpose, mode, nonce and sub rules
export function verifyGoogleState(token: string): GoogleStatePayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    if (
      typeof decoded === 'string' ||
      decoded.purpose !== 'google_state'
    ) {
      throw new UnauthorizedError('Invalid OAuth state');
    }
    const { mode, nonce, sub } = decoded;
    if (mode !== 'signin' && mode !== 'link') {
      throw new UnauthorizedError('Invalid OAuth state');
    }
    if (typeof nonce !== 'string' || nonce.length === 0) {
      throw new UnauthorizedError('Invalid OAuth state');
    }
    if (mode === 'link') {
      // link mode must name the user whose account is being connected
      if (typeof sub !== 'string' || sub.length === 0) {
        throw new UnauthorizedError('Invalid OAuth state');
      }
      return { purpose: 'google_state', mode, nonce, sub };
    }
    // signin mode must NOT carry a user id
    if (sub !== undefined) {
      throw new UnauthorizedError('Invalid OAuth state');
    }
    return { purpose: 'google_state', mode, nonce };
  } catch (error) {
    if (error instanceof UnauthorizedError) throw error;
    // Covers expired tokens and bad signatures with one clear message
    throw new UnauthorizedError('Invalid OAuth state');
  }
}
