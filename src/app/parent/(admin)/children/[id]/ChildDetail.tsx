'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Mascot from '@/components/Mascot';
import { AGE_LOOK, charUrl } from '@/lib/client/kid';
import { AvatarPicker } from '../ChildForm';

const SUBJECT: Record<string, string> = { math: 'Số và Toán', reading: 'Chữ và Đọc', writing: 'Tập viết', drawing: 'Vẽ', logic: 'Tư duy' };
const ERR: Record<string, string> = { name: 'Hãy nhập tên bé.', username: 'Tên đăng nhập 2–24 ký tự: chữ thường không dấu, số, dấu chấm, gạch.', 'username-taken': 'Tên đăng nhập này đã có bé khác dùng.', pin: 'Mã PIN gồm đúng 4 chữ số.', hours: 'Giờ bắt đầu phải sớm hơn giờ kết thúc.' };
const ageText = (a: number[]) => (!a?.length ? 'Bố mẹ tạo' : a.length === 1 ? `${a[0]} tuổi` : `${Math.min(...a)}–${Math.max(...a)} tuổi`);

async function put(id: string, body: any) {
  const r = await fetch(`/api/admin/children/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 401) location.href = '/parent/login';
  return { ok: r.ok, error: (await r.json().catch(() => ({}))).error };
}

export default function ChildDetail({ child, games, created }: { child: any; games: any[]; created: boolean }) {
  const router = useRouter();
  const [c, setC] = useState(child);
  const [form, setForm] = useState({ name: child.name, username: child.username, age: child.age, avatar: child.avatar, dailyLimitMinutes: child.dailyLimitMinutes, from: child.from, to: child.to, learnFirst: child.learnFirst, lang: child.lang, pin: '' });
  const [reset, setReset] = useState(false);
  const [msg, setMsg] = useState(created ? `Đã tạo tài khoản cho ${child.name} với ${child.gameIds.length} game và ${child.lessonIds.length} bài học hợp tuổi.` : '');
  const [err, setErr] = useState('');
  const [showAv, setShowAv] = useState(false);
  const [filterAge, setFilterAge] = useState<'fit' | 'all' | number>('fit');
  const [subject, setSubject] = useState('all');
  const byId = useMemo(() => Object.fromEntries(games.map((g) => [g.id, g])), [games]);

  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg((m) => (m === t ? '' : m)), 2500); };
  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    const body: any = { ...form };
    if (!body.pin) delete body.pin;
    if (form.age !== c.age && reset) body.resetGames = true;
    const r = await put(c.id, body);
    if (!r.ok) return setErr(ERR[r.error] || 'Chưa lưu được.');
    flash('Đã lưu thông tin của bé.');
    setForm((f) => ({ ...f, pin: '' }));
    router.refresh();
    if (body.resetGames) location.reload(); else setC({ ...c, ...body, pin: undefined });
  }
  async function setList(field: 'gameIds' | 'lessonIds', list: string[], note: string) {
    setC((x: any) => ({ ...x, [field]: list }));
    const r = await put(c.id, { [field]: list });
    flash(r.ok ? note : 'Chưa lưu được.');
  }
  const move = (field: 'gameIds' | 'lessonIds', id: string, d: -1 | 1) => {
    const l = [...c[field]]; const i = l.indexOf(id), j = i + d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    setList(field, l, 'Đã đổi thứ tự.');
  };
  const fieldOf = (g: any) => (g.kind === 'lesson' ? 'lessonIds' : 'gameIds') as 'gameIds' | 'lessonIds';
  const has = (g: any) => c[fieldOf(g)].includes(g.id);
  const toggle = (g: any) => {
    const f = fieldOf(g);
    setList(f, has(g) ? c[f].filter((x: string) => x !== g.id) : [...c[f], g.id], has(g) ? `Đã gỡ “${g.title.vi}”.` : `Đã thêm “${g.title.vi}” cho ${c.name}.`);
  };
  const library = games.filter((g) => !g.hidden && !has(g)).filter((g) => subject === 'all' || g.subject === subject).filter((g) => {
    if (filterAge === 'all') return true;
    if (filterAge === 'fit') return !g.builtIn || (g.defaultAges || []).includes(c.age);
    return (g.defaultAges || []).includes(filterAge);
  });
  const remove = async () => {
    if (!confirm(`Xóa tài khoản ${c.name}? Kết quả chơi và tranh của bé cũng bị xóa.`)) return;
    await fetch(`/api/admin/children/${c.id}`, { method: 'DELETE' });
    router.push('/parent'); router.refresh();
  };

  const owned = (field: 'gameIds' | 'lessonIds', label: string) => (
    <div className="panel">
      <h3 style={{ fontSize: 20, marginBottom: 8 }}>{label} <span className="hint">· {c[field].length}</span></h3>
      {c[field].length === 0 && <p className="hint">Chưa có. Thêm ở thư viện bên dưới.</p>}
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {c[field].map((id: string, i: number) => {
          const g = byId[id]; if (!g) return null;
          const older = g.builtIn && g.defaultAges?.length && Math.min(...g.defaultAges) > c.age;
          return (
            <li key={id} className="row" style={{ gap: 8, border: '2px solid #EDE6DA', borderRadius: 12, padding: '4px 8px' }}>
              <span style={{ width: 24, textAlign: 'right', fontWeight: 700 }}>{i + 1}</span>
              <img src={charUrl(g.thumb)} alt="" style={{ width: 40, height: 40 }} />
              <span className="grow"><b>{g.title.vi}</b> <span className="hint">· {ageText(g.defaultAges)}{older ? ' · tuổi lớn hơn' : ''}{!g.builtIn ? ' · bố mẹ tạo' : ''}</span></span>
              <button className="chip" aria-label="Lên" onClick={() => move(field, id, -1)} disabled={i === 0}>▲</button>
              <button className="chip" aria-label="Xuống" onClick={() => move(field, id, 1)} disabled={i === c[field].length - 1}>▼</button>
              <button className="chip" onClick={() => toggle(g)}>Gỡ</button>
            </li>
          );
        })}
      </ol>
    </div>
  );

  return (
    <>
      <div className="row" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <Link href="/parent" className="abtn">← Các bé</Link>
        <Mascot char={c.avatar} expr="happy" anim="wave" size={72} style={{ background: (AGE_LOOK[c.age] || AGE_LOOK[5]).bg, borderRadius: 20, border: '2px solid var(--ink)' }} />
        <div className="grow"><h1 style={{ fontSize: 34 }}>{c.name}</h1><div className="hint">@{c.username} · {c.age} tuổi</div></div>
        <label className="row" style={{ gap: 8, fontWeight: 700 }}>
          <button className="switch" role="switch" aria-checked={c.enabled} aria-label="Cho phép bé vào chơi" onClick={async () => { const v = !c.enabled; setC({ ...c, enabled: v }); await put(c.id, { enabled: v }); flash(v ? 'Bé đã vào chơi được.' : 'Đã khóa tạm tài khoản bé.'); }} />
          {c.enabled ? 'Đang mở' : 'Đang khóa'}
        </label>
      </div>
      <p role="status" className="ok" style={{ margin: 0, minHeight: 22 }}>{msg}</p>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 14, alignItems: 'start' }}>
        {owned('gameIds', 'Game của bé (khu Chơi)')}
        {owned('lessonIds', 'Bài học của bé (khu Học, theo thứ tự)')}
      </section>

      <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 24 }}>Thêm game cho {c.name}</h2>
          <Link href="/parent/games/new" className="abtn">+ Tạo game mới</Link>
        </div>
        <div className="row" style={{ flexWrap: 'wrap', gap: 14 }}>
          <div className="chips" role="group" aria-label="Lọc theo tuổi">
            <button className="chip" aria-pressed={filterAge === 'fit'} onClick={() => setFilterAge('fit')}>Hợp {c.age} tuổi</button>
            {[3, 4, 5, 6, 7, 8, 9, 10].filter((a) => a > c.age).map((a) => <button key={a} className="chip" aria-pressed={filterAge === a} onClick={() => setFilterAge(a)}>{a} tuổi</button>)}
            <button className="chip" aria-pressed={filterAge === 'all'} onClick={() => setFilterAge('all')}>Mọi tuổi</button>
          </div>
          <div className="chips" role="group" aria-label="Lọc theo môn">
            {['all', 'math', 'reading', 'writing', 'drawing', 'logic'].map((s) => <button key={s} className="chip" aria-pressed={subject === s} onClick={() => setSubject(s)}>{s === 'all' ? 'Mọi môn' : SUBJECT[s]}</button>)}
          </div>
        </div>
        {library.length === 0 ? <p className="hint">Không còn game nào trong nhóm này. Thử chọn tuổi lớn hơn hoặc “Mọi tuổi”.</p> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))', gap: 8 }}>
            {library.map((g) => {
              const older = g.builtIn && g.defaultAges?.length && Math.min(...g.defaultAges) > c.age;
              return (
                <div key={g.id} className="row" style={{ gap: 8, border: '2px solid var(--ink)', borderRadius: 14, padding: 8, background: older ? '#FFF7ED' : '#fff' }}>
                  <img src={charUrl(g.thumb)} alt="" style={{ width: 48, height: 48 }} />
                  <span className="grow" style={{ lineHeight: 1.25 }}><b>{g.title.vi}</b><br /><span className="hint" style={{ fontSize: 13 }}>{g.kind === 'lesson' ? 'Bài học' : 'Game'} · {SUBJECT[g.subject]} · {ageText(g.defaultAges)}</span></span>
                  <button className="abtn primary" style={{ minHeight: 36, padding: '0 12px' }} onClick={() => toggle(g)}>Thêm</button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <form onSubmit={saveProfile} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 24 }}>Thông tin và giới hạn</h2>
        <div className="row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <label className="field" style={{ flex: '1 1 200px' }}><span className="lbl">Tên bé</span><input value={form.name} maxLength={30} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field" style={{ flex: '1 1 200px' }}><span className="lbl">Tên đăng nhập</span><input value={form.username} maxLength={24} autoCapitalize="off" onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} /></label>
          <label className="field" style={{ flex: '1 1 140px' }}><span className="lbl">Đổi PIN (4 số)</span><input inputMode="numeric" autoComplete="off" maxLength={4} value={form.pin} placeholder="để trống = giữ nguyên" onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
        </div>
        <div className="field"><span className="lbl">Tuổi</span>
          <div className="chips">{[3, 4, 5, 6, 7, 8, 9, 10].map((a) => <button type="button" key={a} className="chip" aria-pressed={form.age === a} onClick={() => setForm({ ...form, age: a })}>{a} tuổi</button>)}</div>
          {form.age !== c.age && <label className="row" style={{ gap: 8, fontWeight: 600 }}><input type="checkbox" checked={reset} onChange={(e) => setReset(e.target.checked)} style={{ width: 20, height: 20 }} /> Đặt lại game và bài học theo {form.age} tuổi (bỏ danh sách hiện tại)</label>}
        </div>
        <div className="field"><span className="lbl">Ảnh nhân vật</span>
          <div className="row"><img src={charUrl(form.avatar, 'happy')} alt="" style={{ width: 64, height: 64 }} /><button type="button" className="abtn" onClick={() => setShowAv(!showAv)}>{showAv ? 'Đóng' : 'Đổi ảnh'}</button></div>
          {showAv && <AvatarPicker value={form.avatar} onChange={(v) => setForm({ ...form, avatar: v })} />}
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <label className="field" style={{ flex: '1 1 130px' }}><span className="lbl">Phút mỗi ngày</span><input type="number" min={5} max={240} step={5} value={form.dailyLimitMinutes} onChange={(e) => setForm({ ...form, dailyLimitMinutes: +e.target.value })} /></label>
          <label className="field" style={{ flex: '1 1 120px' }}><span className="lbl">Được chơi từ</span><input type="time" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></label>
          <label className="field" style={{ flex: '1 1 120px' }}><span className="lbl">Đến</span><input type="time" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></label>
        </div>
        <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <label className="row" style={{ gap: 8, fontWeight: 600 }}><input type="checkbox" checked={form.learnFirst} onChange={(e) => setForm({ ...form, learnFirst: e.target.checked })} style={{ width: 20, height: 20 }} /> Học trước, chơi sau</label>
          <div className="chips">{(['vi', 'en'] as const).map((l) => <button type="button" key={l} className="chip" aria-pressed={form.lang === l} onClick={() => setForm({ ...form, lang: l })}>{l === 'vi' ? 'Tiếng Việt' : 'English'}</button>)}</div>
        </div>
        {err && <p className="err" role="alert" style={{ margin: 0 }}>{err}</p>}
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <button className="abtn primary">Lưu thông tin</button>
          <button type="button" className="abtn danger" onClick={remove}>Xóa tài khoản bé</button>
        </div>
      </form>
    </>
  );
}
