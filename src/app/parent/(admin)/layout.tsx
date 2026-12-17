import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { isDemo } from '@/lib/db';
import { parentInfo } from '@/lib/store';
import AdminNav from './AdminNav';

export const dynamic = 'force-dynamic';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getAdminSession();
  if (!s) redirect('/parent/login');
  if (s.mustChange) redirect('/parent/password');
  const me = await parentInfo(s.id);
  if (!me) redirect('/parent/login');
  return (
    <div className="adult">
      <div className="wrap">
        <AdminNav name={me.name} email={me.email || me.username || ''} hasPassword={me.hasPassword} />
        <main>
          {isDemo() && <div className="panel" style={{ background: '#FEF3C7', borderColor: '#F59E0B', padding: '10px 14px' }}>Đang chạy chế độ demo: dữ liệu lưu trong file <code>.data/demo-db.json</code>. Đặt <code>MONGODB_URI</code> để dùng MongoDB.</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
