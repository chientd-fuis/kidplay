import { clearAdminSession } from '@/lib/auth';
import { json } from '@/lib/util';

export async function POST() {
  await clearAdminSession();
  return json({ ok: true });
}
