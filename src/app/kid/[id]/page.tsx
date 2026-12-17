import { redirect } from 'next/navigation';
import { childForDevice } from '@/lib/store';
import { BYPASS_LOGIN, getFamilyDevice, getKid } from '@/lib/auth';
import KidApp from '@/kid/KidApp';

export const dynamic = 'force-dynamic';

export default async function KidPage({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const pid = await getFamilyDevice();
  if (!pid) redirect('/');
  const child = await childForDevice(pid, id);
  if (!child || !child.enabled) redirect('/');
  const kid = await getKid();
  // With the temporary login bypass the PIN screen is skipped (KidApp unlocks with an empty PIN).
  return <KidApp child={BYPASS_LOGIN ? { ...child, hasPin: false } : child} unlocked={kid?.childId === id} />;
}
