'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Mascot from '@/components/Mascot';
import Icon from '@/components/Icon';
import { useLang, useServiceWorker } from '@/components/useLang';
import { AGE_LOOK, tr, speak, isMuted, setMuted, unlockAudio, sfx } from '@/lib/client/kid';

type Kid = { id: string; name: string; avatar: string; age: number; enabled: boolean; hasPin: boolean };

// Start screen on the family's iPad: each child taps their own picture.
export default function ChildPicker({ kids }: { kids: Kid[] | null }) {
  const [lang, setLang] = useLang();
  const [muted, setM] = useState(false);
  useServiceWorker();
  useEffect(() => setM(isMuted()), []);
  const cols = !kids ? 1 : kids.length <= 2 ? kids.length || 1 : kids.length <= 4 ? 2 : kids.length <= 6 ? 3 : 4;

  return (
    <div className="kid" style={{ background: 'var(--cream)' }}>
      <div aria-hidden style={{ position: 'absolute', right: -60, top: -80, width: 260, height: 260, borderRadius: '50%', background: 'var(--sun)', border: '4px solid var(--ink)' }} />
      <div aria-hidden style={{ position: 'absolute', left: -40, bottom: -70, width: 240, height: 130, borderRadius: '130px 130px 0 0', background: '#BBF7D0', border: '4px solid var(--ink)' }} />
      <div aria-hidden style={{ position: 'absolute', right: '12%', bottom: -80, width: 320, height: 150, borderRadius: '160px 160px 0 0', background: '#86EFAC', border: '4px solid var(--ink)' }} />
      <div className="kid-page">
        <div className="row" style={{ justifyContent: 'space-between', position: 'relative' }}>
          <div className="row" style={{ gap: 10, fontSize: 32, fontWeight: 800 }}>
            <span style={{ display: 'inline-flex', width: 46, height: 46, borderRadius: 14, background: 'var(--tomato)', border: '4px solid var(--ink)', color: '#fff', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>K</span>
            KidPlay
          </div>
          <div className="row" style={{ marginRight: 'min(120px, 10vw)' }}>
            <div className="seg" role="group" aria-label="Ngôn ngữ / Language">
              <button aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>VI</button>
              <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
            </div>
            <button className="btn round" aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'} onClick={() => { setMuted(!muted); setM(!muted); }}><Icon name={muted ? 'mute' : 'sound'} /></button>
          </div>
        </div>

        {!kids ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, textAlign: 'center', position: 'relative' }}>
            <div className="row" style={{ gap: 0 }}>
              <Mascot char="animals/cat" expr="happy" anim="wave" size="min(180px, 26vh)" />
              <Mascot char="heroes/star-kid" expr="smile" anim="dance" size="min(200px, 28vh)" />
              <Mascot char="fruits/durian" expr="wink" anim="jump" size="min(170px, 24vh)" />
            </div>
            <h1>{lang === 'vi' ? 'Chào mừng đến KidPlay!' : 'Welcome to KidPlay!'}</h1>
            <p className="sub" style={{ maxWidth: 560 }}>{lang === 'vi' ? 'Bố mẹ đăng nhập một lần trên máy này để tạo tài khoản cho bé. Sau đó bé chỉ cần chạm vào ảnh của mình.' : 'Mum or dad signs in once on this device to add the children. Then each child just taps their picture.'}</p>
            <Link href="/parent/login" className="btn sun">{lang === 'vi' ? 'Bố mẹ đăng nhập' : 'Parent sign-in'}</Link>
          </div>
        ) : kids.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, textAlign: 'center', position: 'relative' }}>
            <Mascot char="animals/bunny" expr="wow" anim="idle" size="min(220px, 32vh)" />
            <h1>{lang === 'vi' ? 'Chưa có bạn nhỏ nào' : 'No children yet'}</h1>
            <p className="sub">{lang === 'vi' ? 'Bố mẹ vào khu phụ huynh để thêm tài khoản cho bé.' : 'Add a child in the parent area.'}</p>
            <Link href="/parent" className="btn sun">{lang === 'vi' ? 'Khu phụ huynh' : 'Parent area'}</Link>
          </div>
        ) : (
          <>
            <div className="row" style={{ alignItems: 'flex-end', position: 'relative' }}>
              <h1>{lang === 'vi' ? 'Ai đang chơi nhỉ?' : 'Who is playing?'}</h1>
              <button className="btn sun small" onClick={() => { unlockAudio(); speak(lang === 'vi' ? 'Ai đang chơi nhỉ? Chạm vào ảnh của con nhé' : 'Who is playing? Tap your picture', lang); }}>
                <Icon name="sound" size={22} /> {lang === 'vi' ? 'Nghe' : 'Listen'}
              </button>
            </div>
            <div className="kids" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {kids.map((k) => {
                const look = AGE_LOOK[k.age] || AGE_LOOK[5];
                const body = (
                  <>
                    <Mascot char={k.avatar} expr="smile" anim={k.enabled ? 'idle' : null} size="66%" style={{ filter: k.enabled ? undefined : 'grayscale(1)', opacity: k.enabled ? 1 : 0.45 }} />
                    <span className="nm">{k.name}</span>
                    {!k.enabled && <span className="lbl"><Icon name="lock" size={18} /> {tr('closedByParent', lang)}</span>}
                  </>
                );
                return k.enabled
                  ? <Link key={k.id} href={`/kid/${k.id}`} className="kidcard" style={{ background: look.bg }} onClick={() => { unlockAudio(); sfx.tap(); }}>{body}</Link>
                  : <div key={k.id} className="kidcard off" aria-disabled="true">{body}</div>;
              })}
            </div>
            <Link href="/parent" style={{ position: 'absolute', right: 16, bottom: 10, fontSize: 14, fontWeight: 700, color: 'var(--ink-soft)' }}>{lang === 'vi' ? 'Khu phụ huynh' : 'Parents'}</Link>
          </>
        )}
      </div>
      <div className="rotate"><Mascot char="animals/cat" expr="wow" size={160} />Xoay ngang máy nhé! · Turn your device sideways</div>
      <style>{`
        .kids { flex: 1; min-height: 0; display: grid; grid-auto-rows: minmax(0, 1fr); gap: clamp(12px, 2.4vw, 26px); position: relative; padding: 0 0 26px; max-width: 1100px; width: 100%; margin: 0 auto; }
        .kidcard { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border-radius: 32px; border: 4px solid var(--ink); box-shadow: 0 8px 0 var(--ink); text-decoration: none; color: var(--ink); overflow: hidden; min-height: 0; transition: transform .15s; }
        .kidcard:active { transform: translateY(6px); box-shadow: 0 2px 0 var(--ink); }
        .kidcard.off { border-style: dashed; border-color: #8A7462; background: #EDE6DA; box-shadow: none; }
        .kidcard .mascot { max-height: 72%; }
        .kidcard .nm { font-size: clamp(22px, 4vh, 36px); font-weight: 800; line-height: 1; }
        .kidcard .lbl { display: flex; gap: 6px; align-items: center; font-weight: 800; color: #6B5646; }
      `}</style>
    </div>
  );
}
