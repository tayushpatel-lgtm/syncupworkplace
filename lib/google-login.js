import { createHash, randomBytes } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

export const googleCookie = {
  name: 'syncup_google',
  options: {
    httpOnly: true,
    // Lax, not strict: the cookie has to come along when Google sends them back.
    sameSite: 'lax',
    path: '/api/auth/google',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 600,
  },
};

export function googleLoginEnabled(env = process.env) {
  return !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

/**
 * Passwords go away once Google sign-in is configured. PASSWORD_LOGIN=on keeps
 * both, for the first try, so a mistyped setting can't lock everyone out.
 */
export function passwordLoginEnabled(env = process.env) {
  return !googleLoginEnabled(env) || env.PASSWORD_LOGIN === 'on';
}

/** A path inside this app, or '/'. Backslashes count as slashes to a browser. */
export function safeNext(value) {
  if (typeof value !== 'string' || !/^\/(?![/\\])/.test(value) || /[\u0000-\u001f]/.test(value)) return '/';
  return value;
}

const random = () => randomBytes(32).toString('base64url');

export function startGoogleLogin({ origin, next }) {
  const attempt = { state: random(), nonce: random(), verifier: random(), next: safeNext(next) };
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: `${origin}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email',
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return { url: url.toString(), attempt };
}

/** Check Google's signed answer. Returns the verified email, or throws. */
export async function verifiedEmail(idToken, { nonce, audience, keys }) {
  const { payload } = await jwtVerify(idToken, keys, { issuer: ISSUERS, audience });
  if (!nonce || payload.nonce !== nonce) throw new Error('nonce mismatch');
  if (payload.email_verified !== true || !payload.email) throw new Error('email not verified');
  return String(payload.email).toLowerCase();
}

let googleKeys;

export async function finishGoogleLogin({ origin, code, attempt }) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${origin}/api/auth/google/callback`,
      grant_type: 'authorization_code',
      code_verifier: attempt.verifier,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id_token) throw new Error(`Google refused the code: ${data.error || res.status}`);

  googleKeys ??= createRemoteJWKSet(new URL(CERTS_URL));
  return verifiedEmail(data.id_token, {
    nonce: attempt.nonce,
    audience: process.env.GOOGLE_CLIENT_ID,
    keys: googleKeys,
  });
}
