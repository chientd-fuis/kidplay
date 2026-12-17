import { recordSession } from '@/lib/store';
import { requireKid, isResponse } from '@/lib/guard';
import { body, json } from '@/lib/util';

// Play time and results, sent in small batches (on leaving a game and once a minute), never mid-game.
export async function POST(req: Request) {
  const kid = await requireKid();
  if (isResponse(kid)) return kid;
  const b = await body<{ items?: any[] }>(req);
  const items = Array.isArray(b.items) ? b.items.slice(0, 50) : [b];
  for (const it of items) await recordSession(kid, it);
  return json({ ok: true });
}
