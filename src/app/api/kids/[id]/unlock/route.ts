import { unlockChild } from '@/lib/store';
import { getFamilyDevice, setKidSession } from '@/lib/auth';
import { body, fail, json } from '@/lib/util';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const pid = await getFamilyDevice();
  if (!pid) return fail('device', 401);
  const id = (await params).id;
  const { pin } = await body(req);
  const r = await unlockChild(pid, id, String(pin ?? ''));
  if (!r.ok) return fail(r.error!, r.error === 'closed' ? 404 : 401, { waitMs: r.waitMs || 0, left: r.left });
  await setKidSession(id, pid);
  return json({ ok: true });
}
