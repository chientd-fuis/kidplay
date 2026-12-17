import { createGame, listGames } from '@/lib/store';
import { requireAdmin, isResponse } from '@/lib/guard';
import { body, fail, json } from '@/lib/util';

export const dynamic = 'force-dynamic';
export async function GET() {
  const a = await requireAdmin();
  if (isResponse(a)) return a;
  return json({ games: await listGames(a.id) });
}
export async function POST(req: Request) {
  const a = await requireAdmin();
  if (isResponse(a)) return a;
  const r = await createGame(a.id, await body(req));
  return r.ok ? json(r) : fail(r.error!);
}
