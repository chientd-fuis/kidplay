import { stats } from '@/lib/store';
import { requireAdmin, isResponse } from '@/lib/guard';
import { json } from '@/lib/util';

export const dynamic = 'force-dynamic';
export async function GET() {
  const a = await requireAdmin();
  if (isResponse(a)) return a;
  return json(await stats(a.id));
}
