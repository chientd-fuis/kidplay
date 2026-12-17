import { getAdminSession } from '@/lib/auth';
import { listChildren, listGames, parentInfo } from '@/lib/store';
import GamesPanel from './GamesPanel';

export const dynamic = 'force-dynamic';
export default async function Games() {
  const s = (await getAdminSession())!;
  const [games, kids, me] = await Promise.all([listGames(s.id), listChildren(s.id), parentInfo(s.id)]);
  const slim = games.map(({ config, ...g }) => g);
  return <GamesPanel games={JSON.parse(JSON.stringify(slim))} kids={kids.map((k) => ({ id: k.id, name: k.name, avatar: k.avatar }))} owner={me?.role === 'owner'} />;
}
