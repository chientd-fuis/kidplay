import { getAdminSession } from '@/lib/auth';
import { listChildren, parentInfo } from '@/lib/store';
import GameEditor from '../GameEditor';

export const dynamic = 'force-dynamic';
export default async function NewGame({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const s = (await getAdminSession())!;
  const kids = (await listChildren(s.id)).map((k) => ({ id: k.id, name: k.name, avatar: k.avatar, age: k.age }));
  const me = await parentInfo(s.id);
  return <GameEditor initial={null} startTemplate={(await searchParams).template} kids={kids} owner={me?.role === 'owner'} />;
}
