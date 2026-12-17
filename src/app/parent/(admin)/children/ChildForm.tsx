'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { charUrl } from '@/lib/client/kid';

export const AVATARS = ['animals/cat', 'animals/dog', 'animals/bunny', 'animals/bear', 'animals/panda', 'animals/fox', 'animals/lion', 'animals/chick', 'animals/frog', 'animals/pig',
  'heroes/star-kid', 'heroes/bolt', 'heroes/leafy', 'heroes/wave', 'heroes/little-flame', 'heroes/moonlight', 'fruits/strawberry', 'fruits/durian', 'fruits/apple', 'fruits/grape'];
const ERR: Record<string, string> = {
  name: 'Hãy nhập tên bé.', username: 'Tên đăng nhập 2–24 ký tự: chữ thường không dấu, số, dấu chấm, gạch.', 'username-taken': 'Tên đăng nhập này đã có bé khác dùng.',
  age: 'Hãy chọn tuổi.', avatar: 'Hãy chọn ảnh nhân vật.', pin: 'Mã PIN gồm đúng 4 chữ số.', 'too-many': 'Mỗi gia đình tối đa 12 bé.',
};
// Vietnamese name → login name suggestion: "Bé Na" → "bena"
const suggest = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);

export function AvatarPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Ảnh nhân vật" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: 8 }}>
      {AVATARS.map((a) => (
        <button type="button" role="radio" aria-checked={value === a} key={a} onClick={() => onChange(a)} aria-label={a.split('/')[1]}
          style={{ border: value === a ? '4px solid var(--tomato)' : '2px solid #E5E7EB', borderRadius: 16, background: value === a ? '#FEF3C7' : '#fff', padding: 2 }}>
          <img src={charUrl(a, value === a ? 'happy' : 'smile')} alt="" style={{ width: '100%', aspectRatio: '1', display: 'block' }} />
        </button>
      ))}
    </div>
  );
}

export default function ChildForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [touchedUser, setTouchedUser] = useState(false);
  const [age, setAge] = useState<number | null>(null);
  const [avatar, setAvatar] = useState('animals/cat');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!age) return setErr(ERR.age);
    setBusy(true);
    const r = await fetch('/api/admin/children', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, username, age, avatar, pin }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(ERR[j.error] || 'Chưa tạo được, thử lại.');
    router.push(`/parent/children/${j.id}?created=1`); router.refresh();
  }

  return (
    <>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <Link href="/parent" className="abtn">← Các bé</Link>
        <h1 style={{ fontSize: 34 }}>Thêm bé</h1>
      </div>
      <form onSubmit={submit} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 760 }}>
        <div className="row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div className="field" style={{ flex: '1 1 220px' }}><label htmlFor="cn">Tên bé</label>
            <input id="cn" value={name} maxLength={30} required onChange={(e) => { setName(e.target.value); if (!touchedUser) setUsername(suggest(e.target.value)); }} placeholder="Ví dụ: Na" />
          </div>
          <div className="field" style={{ flex: '1 1 220px' }}><label htmlFor="cu">Tên đăng nhập (user)</label>
            <input id="cu" value={username} maxLength={24} required onChange={(e) => { setTouchedUser(true); setUsername(e.target.value.toLowerCase()); }} placeholder="na" autoCapitalize="off" />
            <span className="hint">Chữ thường không dấu, số, dấu chấm hoặc gạch.</span>
          </div>
        </div>
        <div className="field"><span className="lbl">Tuổi</span>
          <div className="chips" role="radiogroup" aria-label="Tuổi">
            {[3, 4, 5, 6, 7, 8, 9, 10].map((a) => <button type="button" role="radio" key={a} className="chip" aria-checked={age === a} aria-pressed={age === a} onClick={() => setAge(a)} style={{ minWidth: 64 }}>{a} tuổi</button>)}
          </div>
          <span className="hint">Bé sẽ có sẵn game và bài học hợp với tuổi này. Sau đó bạn thêm hoặc bớt game tùy ý.</span>
        </div>
        <div className="field"><span className="lbl">Ảnh nhân vật (bé chạm vào ảnh này để vào chơi)</span><AvatarPicker value={avatar} onChange={setAvatar} /></div>
        <div className="field" style={{ maxWidth: 240 }}><label htmlFor="cp">Mã PIN 4 số</label>
          <input id="cp" inputMode="numeric" autoComplete="off" pattern="\d{4}" maxLength={4} required value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        </div>
        {err && <p className="err" role="alert" style={{ margin: 0 }}>{err}</p>}
        <div className="row"><button className="abtn red" disabled={busy}>{busy ? 'Đang tạo…' : 'Tạo tài khoản bé'}</button><Link href="/parent" className="abtn">Hủy</Link></div>
      </form>
    </>
  );
}
