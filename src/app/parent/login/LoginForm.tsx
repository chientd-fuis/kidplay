'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Mascot from '@/components/Mascot';
import { releaseLandscape } from '@/lib/client/kid';

const GERR: Record<string, string> = {
  'google-off': 'Đăng nhập Google chưa được bật trên máy chủ (thiếu GOOGLE_CLIENT_ID).',
  cancelled: 'Bạn đã hủy đăng nhập Google.',
  state: 'Phiên đăng nhập đã hết hạn, hãy thử lại.',
  google: 'Chưa đăng nhập được bằng Google, hãy thử lại.',
};

export default function LoginForm({ google, error }: { google: boolean; error: string }) {
  const router = useRouter();
  useEffect(() => releaseLandscape(), []);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: f.get('u'), password: f.get('p') }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { router.replace(j.mustChange ? '/parent/password' : '/parent'); router.refresh(); return; }
    setErr(j.error === 'locked' ? `Sai quá nhiều lần. Thử lại sau ${Math.ceil((j.waitMs || 0) / 60000)} phút.` : 'Sai tên đăng nhập hoặc mật khẩu.');
  }
  return (
    <div className="adult" style={{ display: 'flex', flexWrap: 'wrap', background: '#fff' }}>
      <div style={{ flex: '1 1 420px', minWidth: 0, background: 'var(--sun)', borderRight: '4px solid var(--ink)', padding: 44, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 28 }}>
        <div className="row" style={{ fontFamily: 'var(--kid)', fontSize: 28, fontWeight: 800 }}>
          <span style={{ display: 'inline-flex', width: 42, height: 42, borderRadius: 12, background: 'var(--tomato)', border: '4px solid var(--ink)', color: '#fff', alignItems: 'center', justifyContent: 'center' }}>K</span>KidPlay · Phụ huynh
        </div>
        <div>
          <h1 style={{ fontSize: 'clamp(36px, 5vw, 52px)' }}>Khu dành cho bố mẹ</h1>
          <p style={{ fontSize: 18, lineHeight: 1.55, maxWidth: '30em' }}>Bật tắt game cho từng tuổi, đổi mã PIN 4 số, giới hạn giờ chơi và tạo game mới cho con.</p>
        </div>
        <div className="row" style={{ alignItems: 'flex-end', gap: 0 }}>
          <Mascot char="animals/bear" expr="smile" anim="wave" size={170} />
          <Mascot char="heroes/leafy" expr="smile" anim="idle" size={190} />
          <Mascot char="objects/book" expr="happy" anim="dance" size={150} />
        </div>
      </div>
      <div style={{ flex: '1 1 380px', minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '44px 20px' }}>
        <div style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ fontSize: 34 }}>Đăng nhập</h2>
          {google ? (
            <a href="/api/auth/google" className="abtn" style={{ minHeight: 56, fontSize: 17, gap: 12, borderWidth: 3 }}>
              <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Đăng nhập bằng Google
            </a>
          ) : <p className="hint" style={{ margin: 0 }}>Đăng nhập Google chưa được cài trên máy chủ này. Xem README để bật.</p>}
          {GERR[error] && <p className="err" role="alert" style={{ margin: 0 }}>{GERR[error]}</p>}
          <p className="hint" style={{ margin: 0 }}>Mỗi tài khoản Google là một gia đình riêng: bạn tạo tài khoản cho các bé và chọn game cho từng bé. Máy bạn đăng nhập sẽ hiện ảnh các bé ở màn hình đầu.</p>
          <details open={!google}>
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Đăng nhập bằng tài khoản quản trị</summary>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 12 }}>
          <div className="field"><label htmlFor="u">Tên đăng nhập</label><input id="u" name="u" autoComplete="username" required /></div>
          <div className="field"><label htmlFor="p">Mật khẩu</label><input id="p" name="p" type="password" autoComplete="current-password" required /></div>
          {err && <p className="err" role="alert" style={{ margin: 0 }}>{err}</p>}
          <button className="abtn primary" disabled={busy} style={{ minHeight: 52, fontSize: 18 }}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
          <p className="hint" style={{ margin: 0 }}>Tài khoản quản trị tạo sẵn khi cài app (sửa được game có sẵn). Lần đầu đăng nhập phải đổi mật khẩu; sai 5 lần khóa 5 phút.</p>
        </form>
          </details>
        </div>
      </div>
    </div>
  );
}
