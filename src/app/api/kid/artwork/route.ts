import { saveArtwork } from '@/lib/store';
import { requireKid, isResponse } from '@/lib/guard';
import { body, fail, json } from '@/lib/util';

export async function POST(req: Request) {
  const kid = await requireKid();
  if (isResponse(kid)) return kid;
  const { dataUrl } = await body(req);
  return (await saveArtwork(kid, String(dataUrl || ''))) ? json({ ok: true }) : fail('image');
}
