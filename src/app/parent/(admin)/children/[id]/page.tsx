import { notFound } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { getChild, listGames } from '@/lib/store';
import ChildDetail from './ChildDetail';

export const dynamic = 'force-dynamic';
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const s = (await getAdminSession())!;
  const child = await getChild(s.id, (await params).id);
  if (!child) notFound();
  const games = (await listGames(s.id)).map(({ config, ...g }) => g);
  return <ChildDetail child={JSON.parse(JSON.stringify(child))} games={JSON.parse(JSON.stringify(games))} created={(await searchParams).created === '1'} />;
}
