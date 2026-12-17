'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const ERR: Record<string, string> = { short: 'Mật khẩu mới cần ít nhất 8 ký tự.', wrong: 'Mật khẩu hiện tại chưa đúng.', same: 'Mật khẩu mới phải khác mật khẩu cũ.', match: 'Hai lần nhập mật khẩu mới chưa khớp.' };

export default function PasswordForm({ forced, username }: { forced: boolean; username: string }) {
  const router = useRouter();
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get('n1') !== f.get('n2')) return setErr(ERR.match);
    const r = await fetch('/api/admin/password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ oldPassword: f.get('o'), newPassword: f.get('n1') }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(ERR[j.error] || 'Chưa đổi được mật khẩu.');
    setOk(true); setErr('');
    setTimeout(() => { router.replace('/parent'); router.refresh(); }, 900);
  }
  return (
    <div className="adult" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <form onSubmit={submit} className="panel" style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 14, padding: 26 }}>
        <h1 style={{ fontSize: 32 }}>Đổi mật khẩu</h1>
        <p className="hint" style={{ margin: 0 }}>{forced ? 'Đây là lần đầu đăng nhập. Hãy đặt mật khẩu riêng trước khi tiếp tục.' : `Tài khoản: ${username}`}</p>
        <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
        <div className="field"><label htmlFor="o">Mật khẩu hiện tại</label><input id="o" name="o" type="password" autoComplete="current-password" required /></div>
        <div className="field"><label htmlFor="n1">Mật khẩu mới (ít nhất 8 ký tự)</label><input id="n1" name="n1" type="password" autoComplete="new-password" minLength={8} required /></div>
        <div className="field"><label htmlFor="n2">Nhập lại mật khẩu mới</label><input id="n2" name="n2" type="password" autoComplete="new-password" minLength={8} required /></div>
        {err && <p className="err" role="alert" style={{ margin: 0 }}>{err}</p>}
        {ok && <p className="ok" role="status" style={{ margin: 0 }}>Đã đổi mật khẩu.</p>}
        <div className="row"><button className="abtn primary">Lưu mật khẩu</button>{!forced && <Link href="/parent" className="abtn">Hủy</Link>}</div>
      </form>
    </div>
  );
}
