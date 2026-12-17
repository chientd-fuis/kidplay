import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const ADMIN_COOKIE = 'kp_admin';   // parent signed in (30 minutes)
const FAMILY_COOKIE = 'kp_family'; // this device belongs to a family (1 year)
const KID_COOKIE = 'kp_kid';       // a child has entered their PIN (12 hours)

export function secret() {
  const s = process.env.AUTH_SECRET;
  // Real deployments (with MongoDB) must set their own secret; demo mode may use the built-in one.
  if (!s && process.env.NODE_ENV === 'production' && process.env.MONGODB_URI) throw new Error('AUTH_SECRET must be set when MONGODB_URI is set');
  return new TextEncoder().encode(s || 'kidplay-dev-secret-change-me');
}

export async function sign(payload: Record<string, any>, maxAgeSec: number) {
  return new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(Math.floor(Date.now() / 1000) + maxAgeSec).sign(secret());
}
export async function verify(token?: string) {
  if (!token) return null;
  try { return (await jwtVerify(token, secret())).payload as Record<string, any>; } catch { return null; }
}
// TEMPORARY: skip every sign-in (parent login, family device, child PIN) while the UI is being fixed.
// Everyone acts as the owner account. Turn it off by setting KP_BYPASS_LOGIN=0, then remove this.
export const BYPASS_LOGIN = process.env.KP_BYPASS_LOGIN !== '0';
const BYPASS_PARENT = 'owner';

export const cookieOpts = (maxAge: number) => ({ httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' && !process.env.KP_INSECURE_COOKIES, path: '/', maxAge });

// ---- parent
export const ADMIN_MAX_AGE = 30 * 60;
export async function setAdminSession(parentId: string, mustChange: boolean) {
  const c = await cookies();
  c.set(ADMIN_COOKIE, await sign({ sub: parentId, mc: mustChange }, ADMIN_MAX_AGE), cookieOpts(ADMIN_MAX_AGE));
}
export async function getAdminSession(): Promise<{ id: string; mustChange: boolean } | null> {
  const p = await verify((await cookies()).get(ADMIN_COOKIE)?.value);
  if (p) return { id: String(p.sub), mustChange: BYPASS_LOGIN ? false : !!p.mc };
  return BYPASS_LOGIN ? { id: BYPASS_PARENT, mustChange: false } : null;
}
export async function clearAdminSession() { (await cookies()).delete(ADMIN_COOKIE); }

// ---- device: once a parent signs in on a device, the children's start screen shows that family
export async function setFamilyDevice(parentId: string) {
  (await cookies()).set(FAMILY_COOKIE, await sign({ pid: parentId }, 365 * 86400), cookieOpts(365 * 86400));
}
export async function getFamilyDevice(): Promise<string | null> {
  const p = await verify((await cookies()).get(FAMILY_COOKIE)?.value);
  return p ? String(p.pid) : BYPASS_LOGIN ? BYPASS_PARENT : null;
}
export async function clearFamilyDevice() { (await cookies()).delete(FAMILY_COOKIE); }

// ---- child
export async function setKidSession(childId: string, parentId: string) {
  (await cookies()).set(KID_COOKIE, await sign({ cid: childId, pid: parentId }, 12 * 3600), cookieOpts(12 * 3600));
}
export async function getKid(): Promise<{ childId: string; parentId: string } | null> {
  const p = await verify((await cookies()).get(KID_COOKIE)?.value);
  return p ? { childId: String(p.cid), parentId: String(p.pid) } : null;
}
export async function clearKidSession() { (await cookies()).delete(KID_COOKIE); }
