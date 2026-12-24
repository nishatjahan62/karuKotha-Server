
import type { Request, Response } from 'express';
import { env } from '../../config/env';
import {
  NONCE_COOKIE_NAME,
  GOOGLE_STATE_TTL_SECONDS,
} from '../../constants/auth';
import { UnauthorizedError } from '../../errors/HttpError';
import {
  exchangeCode,
  getMe,
  handleGoogleCallback,
  login,
  register,
  startGoogleFlow,
  createGoogleLinkTicket,
  startGoogleLinkWithTicket,
} from './auth.service';
import { sendSuccess } from '../../utils/response';

// Nonce cookie options shared by set and clear.
const nonceCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: GOOGLE_STATE_TTL_SECONDS * 1000,
};

function requireUser(req: Request): { id: string; role: string } {
  if (!req.user) {
    throw new UnauthorizedError('Missing access token');
  }

  return req.user;
}

// Parses a query value that may arrive as string | ParsedQs | array.
function queryString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

// ---------- Email & password ----------

export async function registerHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { accessToken, user } = await register(req.body);

  sendSuccess(
    res,
    { accessToken, user },
    'User registered successfully',
    201,
  );
}

export async function loginHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { accessToken, user } = await login(req.body);

  sendSuccess(res, { accessToken, user }, 'Login successful');
}

export async function meHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const user = await getMe(requireUser(req).id);

  sendSuccess(res, { user }, 'Operation successful');
}

// ---------- Google OAuth ----------

export function googleSigninHandler(
  _req: Request,
  res: Response,
): void {
  const { url, nonce } = startGoogleFlow({ mode: 'signin' });

  res.cookie(NONCE_COOKIE_NAME, nonce, nonceCookieOptions);
  res.redirect(url);
}

// Create a one-time ticket for the authenticated user.
export async function googleLinkTicketHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const result = await createGoogleLinkTicket(requireUser(req).id);

  sendSuccess(
    res,
    result,
    'Google linking ticket created',
  );
}

// Consume the ticket and start Google OAuth.
export async function googleLinkHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const ticket = queryString(req.query.ticket);

  const frontendAccountUrl = new URL('/account', env.FRONTEND_URL);

  if (!ticket) {
    frontendAccountUrl.searchParams.set('link', 'error');
    res.redirect(frontendAccountUrl.toString());
    return;
  }

  try {
    const { url, nonce } = await startGoogleLinkWithTicket(ticket);

    res.cookie(NONCE_COOKIE_NAME, nonce, nonceCookieOptions);
    res.redirect(url);
  } catch {
    frontendAccountUrl.searchParams.set('link', 'error');
    res.redirect(frontendAccountUrl.toString());
  }
}

export async function googleCallbackHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { redirectUrl } = await handleGoogleCallback({
    code: queryString(req.query.code),
    state: queryString(req.query.state),
    googleError: queryString(req.query.error),
    nonce: readNonceCookie(req),
  });

  // Consume nonce before redirecting.
  res.clearCookie(NONCE_COOKIE_NAME, nonceCookieOptions);
  res.redirect(redirectUrl);
}

// ---------- Auth code exchange ----------

export async function exchangeHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const { accessToken, user } = await exchangeCode(req.body.code);

  sendSuccess(res, { accessToken, user }, 'Login successful');
}

// ---------- Helpers ----------

function readNonceCookie(req: Request): string | undefined {
  const header = req.headers.cookie;

  if (!header) {
    return undefined;
  }

  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');

    if (name === NONCE_COOKIE_NAME) {
      return rest.join('=');
    }
  }

  return undefined;
}
