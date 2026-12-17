'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { charUrl } from '@/lib/client/kid';

const TEMPLATE_NAME: Record<string, string> = { count: 'Đếm và chọn số', math: 'Toán', memory: 'Lật thẻ', pattern: 'Quy luật', trace: 'Tập viết', draw: 'Vẽ', choose: 'Chọn đúng' };
const ageText = (a: number[]) => (!a?.length ? '' : a.length === 1 ? `${a[0]} tuổi` : `${Math.min(...a)}–${Math.max(...a)} tuổi`);

export default function GamesPanel({ games, kids, owner }: { games: any[]; kids: { id: string; name: string; avatar: string }[]; owner: boolean }) {
  const router = useRouter();
  const [assign, setAssign] = useState<Record<string, string[]>>(Object.fromEntries(games.map((g) => [g.id, g.childIds])));
  const [tab, setTab] = useState<'mine' | 'built'>(games.some((g) => !g.builtIn) ? 'mine' : 'built');
  const [msg, setMsg] = useState('');

  async function toggle(g: any, kidId: string) {
    const cur = assign[g.id] || [];
    const next = cur.includes(kidId) ? cur.filter((x) => x !== kidId) : [...cur, kidId];
    setAssign((a) => ({ ...a, [g.id]: next }));
    const r = await fetch(`/api/admin/games/${g.id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ childIds: next }) });
    setMsg(r.ok ? 'Đã lưu.' : 'Chưa lưu được.'); setTimeout(() => setMsg(''), 1200);
  }
  async function copy(g: any) {
    const full = await fetch('/api/admin/games').then((r) => r.json()).then((j) => j.games.find((x: any) => x.id === g.id));
    const r = await fetch('/api/admin/games', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...full, title: { vi: g.title.vi + ' (bản của tôi)', en: g.title.en + ' (my copy)' }, childIds: [] }) });
    const j = await r.json();
    if (r.ok) router.push(`/parent/games/${j.id}`);
  }
  async function remove(g: any) {
    if (!confirm(`Xóa "${g.title.vi}"? Game sẽ biến mất khỏi tài khoản của các bé.`)) return;
    await fetch(`/api/admin/games/${g.id}`, { method: 'DELETE' });
    router.refresh();
  }

  const rows = games.filter((g) => (tab === 'mine' ? !g.builtIn : g.builtIn));
  return (
    <>
      <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: 38 }}>Thư viện game</h1>
          <p className="hint" style={{ margin: '6px 0 0' }}>Bấm tên bé để cài hoặc gỡ game cho bé đó. <span role="status" className="ok">{msg}</span></p>
        </div>
        <Link href="/parent/games/new" className="abtn red">+ Tạo game mới</Link>
      </div>
      <div className="chips" role="tablist">
        <button role="tab" className="chip" aria-selected={tab === 'mine'} aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>Game tôi tạo · {games.filter((g) => !g.builtIn).length}</button>
        <button role="tab" className="chip" aria-selected={tab === 'built'} aria-pressed={tab === 'built'} onClick={() => setTab('built')}>Game có sẵn · {games.filter((g) => g.builtIn).length}</button>
      </div>
      {!kids.length && <div className="panel" style={{ background: '#FEF3C7' }}>Chưa có tài khoản bé. <Link href="/parent/children/new">Thêm bé</Link> để cài game.</div>}
      {rows.length === 0 && tab === 'mine' && <div className="panel">Bạn chưa tạo game nào. <Link href="/parent/games/new">Tạo game đầu tiên</Link> hoặc nhân bản một game có sẵn rồi sửa.</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.map((g) => (
          <div key={g.id} className="panel" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '10px 14px' }}>
            <img src={charUrl(g.thumb)} alt="" style={{ width: 52, height: 52 }} />
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <b>{g.title.vi}</b>
              <div className="hint" style={{ fontSize: 13 }}>{g.kind === 'lesson' ? 'Bài học' : 'Game'} · {TEMPLATE_NAME[g.template]}{g.builtIn ? ' · ' + ageText(g.defaultAges) : ''}{g.unit?.vi ? ' · ' + g.unit.vi : ''}</div>
            </div>
            <div className="chips" role="group" aria-label={`Cài ${g.title.vi} cho`} style={{ flex: '2 1 260px' }}>
              {kids.map((k) => (
                <button key={k.id} className="chip" aria-pressed={(assign[g.id] || []).includes(k.id)} onClick={() => toggle(g, k.id)}>
                  <img src={charUrl(k.avatar)} alt="" style={{ width: 22, height: 22, verticalAlign: 'middle', marginRight: 4 }} />{k.name}
                </button>
              ))}
            </div>
            <div className="row" style={{ gap: 4 }}>
              {(!g.builtIn || owner) && <Link className="abtn" style={{ minHeight: 36, fontSize: 13, padding: '0 12px' }} href={`/parent/games/${g.id}`}>Sửa</Link>}
              <button className="abtn" style={{ minHeight: 36, fontSize: 13, padding: '0 12px' }} onClick={() => copy(g)}>Nhân bản</button>
              {!g.builtIn && <button className="abtn danger" style={{ minHeight: 36, fontSize: 13, padding: '0 12px' }} onClick={() => remove(g)}>Xóa</button>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
