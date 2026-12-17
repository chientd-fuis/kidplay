'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { releaseLandscape } from '@/lib/client/kid';

export default function AdminNav({ name, email, hasPassword }: { name: string; email: string; hasPassword: boolean }) {
  const path = usePathname();
  const router = useRouter();
  useEffect(() => releaseLandscape(), []); // the parent area may be used upright
  const links: [string, string, (p: string) => boolean][] = [
    ['/parent', 'Các bé', (p) => p === '/parent' || p.startsWith('/parent/children')],
    ['/parent/games', 'Thư viện game', (p) => p === '/parent/games' || /^\/parent\/games\/(?!new)/.test(p)],
    ['/parent/games/new', 'Tạo game mới', (p) => p.startsWith('/parent/games/new')],
  ];
  if (hasPassword) links.push(['/parent/password', 'Đổi mật khẩu', (p) => p.startsWith('/parent/password')]);
  return (
    <nav className="side" aria-label="Menu phụ huynh">
      <div className="row" style={{ fontFamily: 'var(--kid)', fontSize: 24, fontWeight: 800, padding: '0 8px 4px' }}>
        <span style={{ display: 'inline-flex', width: 38, height: 38, borderRadius: 12, background: 'var(--tomato)', border: '3px solid var(--ink)', color: '#fff', alignItems: 'center', justifyContent: 'center' }}>K</span>Phụ huynh
      </div>
      <div className="hint" style={{ padding: '0 10px 12px', overflowWrap: 'anywhere' }}><b style={{ color: 'var(--ink)' }}>{name}</b><br />{email}</div>
      {links.map(([href, label, on]) => <Link key={href} href={href} aria-current={on(path) ? 'page' : undefined}>{label}</Link>)}
      <Link href="/" target="_blank">Mở màn hình của bé</Link>
      <div style={{ flex: 1 }} />
      <button className="abtn danger" onClick={async () => { await fetch('/api/admin/logout', { method: 'POST' }); router.replace('/parent/login'); router.refresh(); }}>Đăng xuất</button>
    </nav>
  );
}
