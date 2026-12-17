import { clearFamilyDevice, setFamilyDevice } from '@/lib/auth';
import { requireAdmin, isResponse } from '@/lib/guard';
import { body, json } from '@/lib/util';

// Link this device to the signed-in family (or unlink it).
export async function POST(req: Request) {
  const a = await requireAdmin();
  if (isResponse(a)) return a;
  const { link } = await body(req);
  if (link === false) await clearFamilyDevice(); else await setFamilyDevice(a.id);
  return json({ ok: true });
}
