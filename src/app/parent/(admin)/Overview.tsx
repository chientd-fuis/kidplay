'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Mascot from '@/components/Mascot';
import { AGE_LOOK } from '@/lib/client/kid';

export default function Overview({ kids, stats, deviceLinked }: { kids: any[]; stats: any; deviceLinked: boolean }) {
  const router = useRouter();
  const [linked, setLinked] = useState(deviceLinked);
  const link = async (on: boolean) => {
    const r = await fetch('/api/admin/device', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ link: on }) });
    if (r.ok) { setLinked(on); router.refresh(); }
  };
  return (
    <>
      <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: 38 }}>Các bé</h1>
          <p className="hint" style={{ margin: '6px 0 0' }}>Mỗi bé có danh sách game riêng, mặc định theo tuổi. Bấm vào bé để thêm game, kể cả game của tuổi lớn hơn.</p>
        </div>
        <Link href="/parent/children/new" className="abtn red">+ Thêm bé</Link>
      </div>

      {kids.length === 0 ? (
        <div className="panel" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Mascot char="animals/bunny" expr="happy" anim="wave" size={110} />
          <div className="grow">
            <h2 style={{ fontSize: 24 }}>Chưa có tài khoản bé nào</h2>
            <p className="hint">Tạo tài khoản đầu tiên: chỉ cần tên, tên đăng nhập, tuổi, ảnh nhân vật và mã PIN 4 số.</p>
          </div>
          <Link href="/parent/children/new" className="abtn primary">Thêm bé đầu tiên</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: 14 }}>
          {kids.map((k) => (
            <Link key={k.id} href={`/parent/children/${k.id}`} className="panel" style={{ textDecoration: 'none', display: 'flex', gap: 12, alignItems: 'center', opacity: k.enabled ? 1 : 0.6 }}>
              <Mascot char={k.avatar} anim={null} size={84} style={{ background: (AGE_LOOK[k.age] || AGE_LOOK[5]).bg, borderRadius: 22, border: '2px solid var(--ink)' }} />
              <div className="grow">
                <h3 style={{ fontSize: 24 }}>{k.name}</h3>
                <div className="hint">@{k.username} · {k.age} tuổi{k.enabled ? '' : ' · đang khóa'}</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{k.gameIds.length} game · {k.lessonIds.length} bài học</div>
                <div className="hint">Hôm nay: {k.todayMinutes}/{k.dailyLimitMinutes} phút · {k.todayStars} sao</div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="panel" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', background: linked ? '#F0FDF4' : '#FEF3C7' }}>
        <div className="grow">
          <h2 style={{ fontSize: 20 }}>{linked ? 'Máy này đã gắn với gia đình bạn' : 'Máy này chưa gắn với gia đình bạn'}</h2>
          <p className="hint" style={{ margin: '4px 0 0' }}>{linked ? 'Màn hình đầu của máy này hiện ảnh các bé để bé chạm vào chơi. Trên iPad của bé, đăng nhập một lần là máy tự gắn.' : 'Gắn máy này để màn hình đầu hiện các bé của bạn.'}</p>
        </div>
        {linked ? <button className="abtn" onClick={() => link(false)}>Bỏ gắn máy này</button> : <button className="abtn primary" onClick={() => link(true)}>Gắn máy này</button>}
      </div>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: 14 }}>
        <div className="panel">
          <h2 style={{ fontSize: 22, marginBottom: 10 }}>Lượt chơi gần đây</h2>
          {stats.recent.length ? (
            <div className="scroll">
              <table className="t">
                <thead><tr><th scope="col" style={{ width: '22%', textAlign: 'left' }}>Bé</th><th scope="col" style={{ width: '36%', textAlign: 'left' }}>Game</th><th scope="col" style={{ width: '14%' }}>Đúng</th><th scope="col" style={{ width: '12%' }}>Sao</th><th scope="col" style={{ width: '16%' }}>Lúc</th></tr></thead>
                <tbody>
                  {stats.recent.map((r: any, i: number) => (
                    <tr key={i}><th scope="row">{r.child}</th><td style={{ textAlign: 'left' }}>{r.game}{r.kind === 'lesson' ? ' (bài học)' : ''}</td><td>{r.correct}/{r.total}</td><td>{r.stars}</td><td>{new Date(r.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="hint">Chưa có lượt chơi nào.</p>}
        </div>
        <div className="panel">
          <h2 style={{ fontSize: 22, marginBottom: 10 }}>Phòng tranh của các bé</h2>
          {stats.artworks.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              {stats.artworks.map((a: any) => (
                <a key={a.id} href={a.dataUrl} download={`tranh-${a.child}-${a.at}.jpg`} title={`Tranh của ${a.child} · bấm để tải`}><img src={a.dataUrl} alt={`Tranh của ${a.child}`} style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', border: '2px solid var(--ink)', borderRadius: 10 }} /></a>
              ))}
            </div>
          ) : <p className="hint">Tranh bé lưu từ game vẽ sẽ hiện ở đây.</p>}
        </div>
      </section>
    </>
  );
}
