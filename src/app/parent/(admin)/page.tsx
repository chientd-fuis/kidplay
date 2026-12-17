import { getAdminSession, getFamilyDevice } from '@/lib/auth';
import { listChildren, stats } from '@/lib/store';
import Overview from './Overview';

export const dynamic = 'force-dynamic';
export default async function Page() {
  const s = (await getAdminSession())!;
  const [kids, st, device] = await Promise.all([listChildren(s.id), stats(s.id), getFamilyDevice()]);
  return <Overview kids={JSON.parse(JSON.stringify(kids))} stats={st} deviceLinked={device === s.id} />;
}
