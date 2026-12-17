import { bundle } from '@/lib/store';
import { getKid } from '@/lib/auth';
import { fail, json } from '@/lib/util';

export const dynamic = 'force-dynamic';
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const kid = await getKid();
  const id = (await params).id;
  if (!kid || kid.childId !== id) return fail('pin', 401);
  const b = await bundle(kid.parentId, id);
  return b ? json(b) : fail('closed', 404);
}
