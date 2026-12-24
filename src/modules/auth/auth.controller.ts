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
} from './auth.service';
import { sendSuccess } from '../../utils/response';

// Nonce cookie options shared by set and clear — same name/path/maxAge
const nonceCookieOptions = {
  httpOnly: true, // JavaScript can never read the nonce
  // Secure cookies are rejected on plain-HTTP localhost, so only production
  secure: env.NODE_ENV === 'production',
  // Strict would be dropped when Google redirects back cross-site;
  // Lax still sends it on this top-level navigation
  sameSite: 'lax' as const,
  path: '/',
  maxAge: GOOGLE_STATE_TTL_SECONDS * 1000,
};

function requireUser(req: Request): { id: string; role: string } {
  // authenticate() always sets it; guard keeps TypeScript satisfied
  if (!req.user) {
    throw new UnauthorizedError('Missing access token');
  }
  return req.user;
}

// Parses a query value that may arrive as string | ParsedQs | array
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

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const { accessToken, user } = await login(req.body);
  sendSuccess(res, { accessToken, user }, 'Login successful');
}

export async function meHandler(req: Request, res: Response): Promise<void> {
  const user = await getMe(requireUser(req).id);
  sendSuccess(res, { user }, 'Operation successful');
}

// ---------- Google OAuth ----------

export function googleSigninHandler(_req: Request, res: Response): void {
  // one-time cookie + signed state carry the nonce through Google's redirect
  const { url, nonce } = startGoogleFlow({ mode: 'signin' });
  res.cookie(NONCE_COOKIE_NAME, nonce, nonceCookieOptions);
  res.redirect(url);
}

export function googleLinkHandler(req: Request, res: Response): void {
  const { url, nonce } = startGoogleFlow({
    mode: 'link',
    sub: requireUser(req).id,
  });
  res.cookie(NONCE_COOKIE_NAME, nonce, nonceCookieOptions);
  res.redirect(url);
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
  // nonce is single-use: consume it before sending the browser onward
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

// ---------- helpers ----------

// Cookie header is "a=b; c=d" — pull out just our nonce (no cookie-parser dep)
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
