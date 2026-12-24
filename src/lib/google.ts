import { OAuth2Client, type TokenPayload } from 'google-auth-library';
import { AUTH_PROVIDER_GOOGLE } from '../constants/auth';
import { env } from '../config/env';
import { HttpError, UnauthorizedError } from '../errors/HttpError';

// Normalized Google profile — providerAccountId is Google's stable `sub`
export interface GoogleProfile {
  provider: typeof AUTH_PROVIDER_GOOGLE;
  providerAccountId: string;
  email: string;
  name?: string;
}

interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

// Google login is optional — without full config every call fails with a
// clean 503 instead of crashing the server at startup
function requireGoogleConfig(): GoogleConfig {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    throw new HttpError(503, 'Google sign-in is not configured');
  }
  return {
    clientId: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    redirectUri: GOOGLE_REDIRECT_URI,
  };
}

// One shared client per process instead of one per request
let cachedClient: OAuth2Client | null = null;

function getOAuth2Client(): OAuth2Client {
  const config = requireGoogleConfig();
  cachedClient ??= new OAuth2Client(
    config.clientId,
    config.clientSecret,
    config.redirectUri,
  );
  return cachedClient;
}

// Builds Google's consent page URL carrying the signed OAuth state
export function getGoogleAuthUrl(state: string): string {
  const config = requireGoogleConfig();
  const client = getOAuth2Client();
  return client.generateAuthUrl({
    access_type: 'online', // one-time code only — no refresh token needed
    scope: ['openid', 'email', 'profile'],
    redirect_uri: config.redirectUri,
    state,
  });
}

// Exchanges the Google authorization code for tokens and returns the verified profile
export async function exchangeGoogleAuthCode(
  code: string,
): Promise<GoogleProfile> {
  const client = getOAuth2Client();
  let idToken: string;
  try {
    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) {
      throw new UnauthorizedError('Google did not return an ID token');
    }
    idToken = tokens.id_token;
  } catch (error) {
    if (error instanceof UnauthorizedError) throw error;
    // Library errors are technical — clients get one clear message instead
    throw new UnauthorizedError('Invalid or expired Google authorization code');
  }
  return verifyGoogleIdToken(idToken);
}

// Verifies signature and audience, then requires a verified email before use
export async function verifyGoogleIdToken(
  idToken: string,
): Promise<GoogleProfile> {
  const config = requireGoogleConfig();
  const client = getOAuth2Client();
  let payload: TokenPayload | undefined;
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: config.clientId,
    });
    payload = ticket.getPayload();
  } catch {
    // Invalid signature, wrong audience or expired token — same clear message
    throw new UnauthorizedError('Google ID token verification failed');
  }
  if (!payload) {
    throw new UnauthorizedError('Invalid Google ID token');
  }
  if (payload.email_verified !== true) {
    throw new UnauthorizedError('Google account email is not verified');
  }
  if (!payload.sub || !payload.email) {
    throw new UnauthorizedError('Google ID token is missing required claims');
  }
  return {
    provider: AUTH_PROVIDER_GOOGLE,
    providerAccountId: payload.sub, // Google's `sub` never changes — safe Account key
    email: payload.email,
    name: payload.name,
  };
}
