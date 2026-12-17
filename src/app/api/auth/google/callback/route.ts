import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { exchangeCode } from '@/lib/google';
import { googleLogin } from '@/lib/store';
import { setAdminSession, setFamilyDevice } from '@/lib/auth';

// Step 2: Google sends the parent back with a one-time code.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const base = process.env.APP_URL || url.origin;
  const jar = await cookies();
  const [state, nonce] = (jar.get('kp_oauth')?.value || '').split('.');
  jar.delete('kp_oauth');
  const back = (err: string) => NextResponse.redirect(new URL('/parent/login?error=' + err, base));
  if (!state || url.searchParams.get('state') !== state) return back('state');
  const code = url.searchParams.get('code');
  if (!code) return back(url.searchParams.get('error') === 'access_denied' ? 'cancelled' : 'google');
  try {
    const user = await exchangeCode(url.origin, code, nonce);
    const id = await googleLogin(user);
    await setAdminSession(id, false);
    await setFamilyDevice(id);
    return NextResponse.redirect(new URL('/parent', base));
  } catch (e) {
    console.error('Google sign-in failed:', e);
    return back('google');
  }
}
