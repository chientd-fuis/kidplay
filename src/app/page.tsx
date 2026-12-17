import { getFamilyDevice } from '@/lib/auth';
import { familyChildren } from '@/lib/store';
import ChildPicker from './ChildPicker';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const pid = await getFamilyDevice();
  const kids = pid ? await familyChildren(pid) : null;
  return <ChildPicker kids={kids} />;
}
