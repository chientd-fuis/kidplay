import { deleteGame, updateGame } from '@/lib/store';
import { requireAdmin, isResponse } from '@/lib/guard';
import { body, fail, json } from '@/lib/util';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin();
  if (isResponse(a)) return a;
  const r = await updateGame(a.id, (await params).id, await body(req));
  return r.ok ? json(r) : fail(r.error!, r.error === 'missing' ? 404 : r.error === 'built-in' ? 403 : 400);
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin();
  if (isResponse(a)) return a;
  const r = await deleteGame(a.id, (await params).id);
  return r.ok ? json(r) : fail('missing', 404);
}
