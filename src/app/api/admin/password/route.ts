import { changePassword } from '@/lib/store';
import { setAdminSession } from '@/lib/auth';
import { requireAdmin, isResponse } from '@/lib/guard';
import { body, fail, json } from '@/lib/util';

export async function POST(req: Request) {
  const a = await requireAdmin(true);
  if (isResponse(a)) return a;
  const { oldPassword, newPassword } = await body(req);
  const r = await changePassword(a.id, oldPassword, newPassword);
  if (!r.ok) return fail(r.error!, 400);
  await setAdminSession(a.id, false);
  return json({ ok: true });
}
