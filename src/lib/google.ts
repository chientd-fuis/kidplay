// "Sign in with Google" (OpenID Connect, authorization code flow). Needs GOOGLE_CLIENT_ID,
// GOOGLE_CLIENT_SECRET and APP_URL. The endpoints can be overridden for tests.
import 'server-only';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const AUTH_URL = process.env.GOOGLE_AUTH_URL || 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = process.env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token';
const JWKS_URL = process.env.GOOGLE_JWKS_URL || 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = process.env.GOOGLE_ISSUER ? [process.env.GOOGLE_ISSUER] : ['https://accounts.google.com', 'accounts.google.com'];

export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export function redirectUri(origin: string) {
  return (process.env.APP_URL || origin).replace(/\/$/, '') + '/api/auth/google/callback';
}

export function authorizeUrl(origin: string, state: string, nonce: string) {
  const u = new URL(AUTH_URL);
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(origin), response_type: 'code',
    scope: 'openid email profile', state, nonce, prompt: 'select_account',
  }).toString();
  return u.toString();
}

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

// Swap the one-time code for an ID token and check its signature, issuer, audience and nonce.
export async function exchangeCode(origin: string, code: string, nonce: string) {
  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri(origin), grant_type: 'authorization_code' }),
  });
  if (!r.ok) throw new Error('token exchange failed: ' + r.status);
  const { id_token } = await r.json();
  jwks = jwks || createRemoteJWKSet(new URL(JWKS_URL));
  const { payload } = await jwtVerify(id_token, jwks, { issuer: ISSUERS, audience: process.env.GOOGLE_CLIENT_ID! });
  if (payload.nonce !== nonce) throw new Error('nonce mismatch');
  if (!payload.email || payload.email_verified === false) throw new Error('email not verified');
  return { sub: String(payload.sub), email: String(payload.email).toLowerCase(), name: String(payload.name || payload.email), picture: payload.picture ? String(payload.picture) : null };
}
