import 'server-only';
import { headers } from 'next/headers';
import { getAdminSession, setAdminSession, getKid } from './auth';
import { fail } from './util';

async function sameOrigin() {
  const h = await headers();
  const origin = h.get('origin');
  return !origin || new URL(origin).host === h.get('host');
}

// For parent API routes: the signed-in parent's id, or a 401/403 response. Renews the 30-minute session.
export async function requireAdmin(allowMustChange = false): Promise<{ id: string } | Response> {
  if (!(await sameOrigin())) return fail('origin', 403);
  const s = await getAdminSession();
  if (!s) return fail('login', 401);
  if (s.mustChange && !allowMustChange) return fail('change-password', 403);
  await setAdminSession(s.id, s.mustChange);
  return { id: s.id };
}

export async function requireKid(): Promise<{ childId: string; parentId: string } | Response> {
  if (!(await sameOrigin())) return fail('origin', 403);
  return (await getKid()) || fail('pin', 401);
}
export const isResponse = (x: any): x is Response => x instanceof Response;
