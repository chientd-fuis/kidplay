import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { parentInfo } from '@/lib/store';
import PasswordForm from './PasswordForm';

export const dynamic = 'force-dynamic';
export default async function Password() {
  const s = await getAdminSession();
  if (!s) redirect('/parent/login');
  const a = await parentInfo(s.id);
  if (!a?.hasPassword) redirect('/parent');
  return <PasswordForm forced={!!a?.mustChange} username={a?.username || ''} />;
}
