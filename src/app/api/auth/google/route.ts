import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { authorizeUrl, googleEnabled } from '@/lib/google';
import { cookieOpts } from '@/lib/auth';

// Step 1: send the parent to Google. state and nonce stop forged or replayed answers.
export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  if (!googleEnabled()) return NextResponse.redirect(new URL('/parent/login?error=google-off', process.env.APP_URL || origin));
  const state = randomBytes(16).toString('hex'), nonce = randomBytes(16).toString('hex');
  const res = NextResponse.redirect(authorizeUrl(origin, state, nonce));
  res.cookies.set('kp_oauth', `${state}.${nonce}`, { ...cookieOpts(600), sameSite: 'lax' });
  return res;
}
