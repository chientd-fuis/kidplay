import { clearKidSession } from '@/lib/auth';
import { json } from '@/lib/util';

export async function POST() {
  await clearKidSession();
  return json({ ok: true });
}
