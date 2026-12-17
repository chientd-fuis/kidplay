import { passwordLogin } from '@/lib/store';
import { setAdminSession, setFamilyDevice } from '@/lib/auth';
import { body, fail, json } from '@/lib/util';

export async function POST(req: Request) {
  const { username, password } = await body(req);
  const r = await passwordLogin(username, password);
  if (!r.ok) return fail(r.error!, 401, { waitMs: r.waitMs || 0 });
  await setAdminSession(r.id!, r.mustChange!);
  await setFamilyDevice(r.id!);
  return json({ ok: true, mustChange: r.mustChange });
}
