import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { listChildren, listGames, parentInfo } from '@/lib/store';
import GameEditor from '../GameEditor';

export const dynamic = 'force-dynamic';
export default async function EditGame({ params }: { params: Promise<{ id: string }> }) {
  const s = (await getAdminSession())!;
  const { id } = await params;
  const g = (await listGames(s.id)).find((x) => x.id === id);
  if (!g) notFound();
  const me = await parentInfo(s.id);
  if (g.builtIn && me?.role !== 'owner') redirect('/parent/games');
  const kids = (await listChildren(s.id)).map((k) => ({ id: k.id, name: k.name, avatar: k.avatar, age: k.age }));
  return <GameEditor initial={JSON.parse(JSON.stringify(g))} kids={kids} owner={me?.role === 'owner'} />;
}
