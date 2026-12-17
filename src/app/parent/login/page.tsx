import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { googleEnabled } from '@/lib/google';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const s = await getAdminSession();
  if (s) redirect(s.mustChange ? '/parent/password' : '/parent');
  return <LoginForm google={googleEnabled()} error={(await searchParams).error || ''} />;
}
