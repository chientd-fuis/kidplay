import { familyChildren } from '@/lib/store';
import { getFamilyDevice } from '@/lib/auth';
import { json } from '@/lib/util';

export const dynamic = 'force-dynamic';
// The children of the family this device belongs to (names and pictures only).
export async function GET() {
  const pid = await getFamilyDevice();
  return json({ children: pid ? await familyChildren(pid) : [], linked: !!pid });
}
