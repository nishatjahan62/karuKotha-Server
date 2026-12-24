import bcrypt from 'bcryptjs';
import {
  BCRYPT_COST,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
} from '../constants/auth';
import { BadRequestError } from '../errors/HttpError';

// bcrypt caps input at 72 bytes and we require a minimum length — checked
// here so an invalid password can never be stored or compared by mistake
function assertPasswordRules(password: string): void {
  if (password.length < PASSWORD_MIN_LENGTH) {
    throw new BadRequestError(
      `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
    );
  }
  if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    throw new BadRequestError(
      `Password must be at most ${PASSWORD_MAX_BYTES} bytes`,
    );
  }
}

// Hashes a password with bcrypt before it is stored (never log the result)
export async function hashPassword(password: string): Promise<string> {
  assertPasswordRules(password);
  return bcrypt.hash(password, BCRYPT_COST);
}

// Returns false instead of throwing for rule violations so a bad login
// attempt just fails cleanly and the route can answer with one uniform 401
export async function comparePassword(
  password: string,
  hashedPassword: string,
): Promise<boolean> {
  try {
    assertPasswordRules(password);
  } catch {
    return false;
  }
  return bcrypt.compare(password, hashedPassword);
}
