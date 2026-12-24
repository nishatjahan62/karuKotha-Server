// bcrypt work factor — 12 keeps hashing slow enough to resist brute force
export const BCRYPT_COST = 12;

// Password length limits checked before hashing
export const PASSWORD_MIN_LENGTH = 8;
// A linking ticket is valid for only one minute
export const GOOGLE_LINK_TICKET_TTL_SECONDS = 60;

// bcrypt silently truncates input past 72 bytes, so validation must stop there
export const PASSWORD_MAX_BYTES = 72;

// The only OAuth provider this app supports
export const AUTH_PROVIDER_GOOGLE = 'google';

// One-time auth codes stay valid briefly to limit the reuse window
export const AUTH_CODE_TTL_SECONDS = 60;

// OAuth state only needs to live long enough to finish the redirect round-trip
export const GOOGLE_STATE_TTL_SECONDS = 300;

// Cookie name binding the OAuth nonce to the browser during that round-trip
export const NONCE_COOKIE_NAME = 'oauth_nonce';
