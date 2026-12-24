import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  AUTH_CODE_TTL_SECONDS,
  AUTH_PROVIDER_GOOGLE,
    GOOGLE_LINK_TICKET_TTL_SECONDS,
} from '../../constants/auth';
import { env } from '../../config/env';
import { ConflictError, UnauthorizedError } from '../../errors/HttpError';
import { exchangeGoogleAuthCode, getGoogleAuthUrl } from '../../lib/google';
import {
  signAccessToken,
  signGoogleState,
  verifyGoogleState,
} from '../../lib/jwt';
import { hashPassword, comparePassword } from '../../lib/password';
import { isUniqueViolation, prisma } from '../../lib/prisma';
import type { UserRole } from '../../generated/prisma/client';
import type { GoogleProfile } from '../../lib/google';
import type { GoogleStatePayload } from '../../lib/jwt';
import type {
  CallbackParams,
  LoginInput,
  RegisterInput,
  SafeUser,
  StartFlowInput,
} from './auth.types';

function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}): SafeUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

// emails stored lowercase so uniqueness does not depend on capitalization
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function frontendUrl(params: Record<string, string>): string {
  const url = new URL(env.FRONTEND_URL);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

const fail = (error: string) => ({ redirectUrl: frontendUrl({ error }) });

// ---------- Email & password ----------

export async function register(
  input: RegisterInput,
): Promise<{ accessToken: string; user: SafeUser }> {
  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: normalizeEmail(input.email),
        password: await hashPassword(input.password),
        // Public registration can only create customers.
        role: 'CUSTOMER',
      },
    });

    return {
      accessToken: signAccessToken({
        id: user.id,
        role: user.role,
      }),
      user: toSafeUser(user),
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError('Email already registered');
    }

    throw error;
  }
}

export async function login(
  input: LoginInput,
): Promise<{ accessToken: string; user: SafeUser }> {
  const user = await prisma.user.findUnique({
    where: { email: normalizeEmail(input.email) },
  });
  // identical message for unknown email, wrong password and Google-only
  // accounts (password is null) — never reveal which one it was
  if (!user || !user.password) {
    throw new UnauthorizedError('Invalid email or password');
  }
  const valid = await comparePassword(input.password, user.password);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password');
  }
  return {
    accessToken: signAccessToken({ id: user.id, role: user.role }),
    user: toSafeUser(user),
  };
}

export async function getMe(userId: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  // token outlived the account (deleted user) → treat as unauthenticated
  if (!user) {
    throw new UnauthorizedError('Invalid access token');
  }
  return toSafeUser(user);
}

// ---------- Google OAuth ----------

// nonce travels two ways: HttpOnly cookie (browser) + signed state (Google)
export function startGoogleFlow(input: StartFlowInput): {
  url: string;
  nonce: string;
} {
  const nonce = randomBytes(16).toString('hex');
  const state =
    input.mode === 'link'
      ? signGoogleState({ mode: 'link', nonce, sub: input.sub })
      : signGoogleState({ mode: 'signin', nonce });
  return { url: getGoogleAuthUrl(state), nonce };
}

// hashes are compared in constant time — plain === would leak length info
function nonceMatches(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

function hashAuthCode(rawCode: string): string {
  return createHash('sha256').update(rawCode).digest('hex');
}

function hashLinkTicket(ticket: string): string {
  return createHash('sha256').update(ticket).digest('hex');
}

export async function createGoogleLinkTicket(
  userId: string,
): Promise<{ ticket: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });

  if (!user) {
    throw new UnauthorizedError('Invalid user');
  }

  const rawTicket = randomBytes(32).toString('base64url');

  await prisma.oAuthLinkTicket.create({
    data: {
      ticketHash: hashLinkTicket(rawTicket),
      userId,
      expiresAt: new Date(
        Date.now() + GOOGLE_LINK_TICKET_TTL_SECONDS * 1000,
      ),
    },
  });

  return { ticket: rawTicket };
}

export async function startGoogleLinkWithTicket(
  rawTicket: string,
): Promise<{ url: string; nonce: string }> {
  const record = await prisma.oAuthLinkTicket.findUnique({
    where: {
      ticketHash: hashLinkTicket(rawTicket),
    },
  });

  if (
    !record ||
    record.usedAt ||
    record.expiresAt <= new Date()
  ) {
    throw new UnauthorizedError('Invalid or expired linking ticket');
  }

  // Atomic one-time consumption prevents concurrent ticket reuse.
  const consumed = await prisma.oAuthLinkTicket.updateMany({
    where: {
      id: record.id,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: {
      usedAt: new Date(),
    },
  });

  if (consumed.count === 0) {
    throw new UnauthorizedError('Invalid or expired linking ticket');
  }

  return startGoogleFlow({
    mode: 'link',
    sub: record.userId,
  });
}

// Only the hash is stored — a database leak still cannot be replayed
async function issueAuthCode(userId: string): Promise<{ redirectUrl: string }> {
  const rawCode = randomBytes(32).toString('base64url');
  await prisma.authCode.create({
    data: {
      codeHash: hashAuthCode(rawCode),
      userId,
      expiresAt: new Date(Date.now() + AUTH_CODE_TTL_SECONDS * 1000),
    },
  });
  // opaque code goes to the frontend — never an access token in a URL
  return { redirectUrl: frontendUrl({ code: rawCode }) };
}

export async function handleGoogleCallback(
  params: CallbackParams,
): Promise<{ redirectUrl: string }> {
  // user denied consent on Google's page
  if (params.googleError || !params.code || !params.state) {
    return fail('google_denied');
  }

  // signature, expiry, purpose and mode are checked inside
  let state: GoogleStatePayload;
  try {
    state = verifyGoogleState(params.state);
  } catch {
    return fail('invalid_state');
  }

  // cookie nonce must exist and match the state nonce (CSRF/replay guard)
  if (!params.nonce || !nonceMatches(params.nonce, state.nonce)) {
    return fail('nonce_mismatch');
  }

  let profile: GoogleProfile;
  try {
    profile = await exchangeGoogleAuthCode(params.code);
  } catch (error) {
    if (
      error instanceof UnauthorizedError &&
      error.message.includes('not verified')
    ) {
      return fail('google_unverified');
    }
    return fail('google_failed');
  }

  if (state.mode === 'link') {
    // sub was signed server-side when linking started — not client input
    if (!state.sub) {
      return fail('invalid_state');
    }
    return linkGoogleAccount(state.sub, profile);
  }
  return signInWithGoogle(profile);
}

async function signInWithGoogle(
  profile: GoogleProfile,
): Promise<{ redirectUrl: string }> {
  const accountKey = {
    provider_providerAccountId: {
      provider: AUTH_PROVIDER_GOOGLE,
      providerAccountId: profile.providerAccountId,
    },
  };

  const linked = await prisma.account.findUnique({
    where: accountKey,
    include: { user: true },
  });
  if (linked) {
    return issueAuthCode(linked.user.id);
  }

  const localUser = await prisma.user.findUnique({
    where: { email: normalizeEmail(profile.email) },
  });
  if (localUser) {
    // never auto-link: matching email alone must not merge identities
    return fail('email_exists');
  }

  try {
    // user + account are created together so a partial state is impossible
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: profile.name ?? profile.email.split('@')[0] ?? 'User',
          email: normalizeEmail(profile.email),
          // Google-only user: password stays null
          role: 'CUSTOMER',
        },
      });
      await tx.account.create({
        data: {
          userId: created.id,
          provider: AUTH_PROVIDER_GOOGLE,
          providerAccountId: profile.providerAccountId,
        },
      });
      return created;
    });
    return issueAuthCode(user.id);
  } catch (error) {
    if (!isUniqueViolation(error)) {
      throw error;
    }
    // someone won a race — reuse the account if it now exists, otherwise a
    // concurrent local registration claimed the email (same safe answer)
    const winner = await prisma.account.findUnique({
      where: accountKey,
      include: { user: true },
    });
    if (winner) {
      return issueAuthCode(winner.user.id);
    }
    return fail('email_exists');
  }
}

async function linkGoogleAccount(
  userId: string,
  profile: GoogleProfile,
): Promise<{ redirectUrl: string }> {
  const accountKey = {
    provider_providerAccountId: {
      provider: AUTH_PROVIDER_GOOGLE,
      providerAccountId: profile.providerAccountId,
    },
  };

  try {
    await prisma.account.create({
      data: {
        userId,
        provider: AUTH_PROVIDER_GOOGLE,
        providerAccountId: profile.providerAccountId,
      },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) {
      throw error;
    }
    // unique constraint is the concurrency guard — re-check who owns it
    const existing = await prisma.account.findUnique({ where: accountKey });
    if (existing?.userId === userId) {
      return fail('already_linked');
    }
    return fail('account_taken');
  }
  // email and password are untouched by linking
  return { redirectUrl: frontendUrl({ link: 'success' }) };
}

// ---------- Auth code exchange ----------

export async function exchangeCode(
  rawCode: string,
): Promise<{ accessToken: string; user: SafeUser }> {
  const record = await prisma.authCode.findUnique({
    where: { codeHash: hashAuthCode(rawCode) },
    include: { user: true },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new UnauthorizedError('Invalid or expired code');
  }
  // atomic claim: of two simultaneous requests only one flips usedAt
  const consumed = await prisma.authCode.updateMany({
    where: { id: record.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (consumed.count === 0) {
    throw new UnauthorizedError('Invalid or expired code');
  }
  return {
    accessToken: signAccessToken({
      id: record.user.id,
      role: record.user.role,
    }),
    user: toSafeUser(record.user),
  };
}
