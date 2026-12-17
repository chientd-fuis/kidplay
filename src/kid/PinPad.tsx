'use client';
import { useState } from 'react';
import Link from 'next/link';
import Mascot from '@/components/Mascot';
import Icon from '@/components/Icon';
import { AGE_LOOK, Lang, sfx, tr, unlockAudio } from '@/lib/client/kid';

export default function PinPad({ child, lang, onOk }: { child: { id: string; name: string; avatar: string; age: number }; lang: Lang; onOk: () => void }) {
  const [code, setCode] = useState('');
  const [state, setState] = useState<'idle' | 'bad' | 'locked' | 'ok' | 'busy'>('idle');
  const look = { char: child.avatar, bg: (AGE_LOOK[child.age] || AGE_LOOK[5]).bg };

  async function press(k: string) {
    unlockAudio();
    if (state === 'ok' || state === 'busy' || state === 'locked') return;
    sfx.tap();
    if (k === 'del') { setCode((c) => c.slice(0, -1)); setState('idle'); return; }
    const next = (state === 'bad' ? '' : code) + k;
    setState('idle');
    setCode(next);
    if (next.length < 4) return;
    setState('busy');
    const r = await fetch(`/api/kids/${child.id}/unlock`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pin: next }) });
    if (r.ok) { setState('ok'); sfx.good(); setTimeout(onOk, 700); return; }
    const j = await r.json().catch(() => ({}));
    sfx.bad();
    if (j.error === 'locked') {
      setState('locked');
      setTimeout(() => { setState('idle'); setCode(''); }, Math.min(j.waitMs || 60000, 60000));
    } else setState('bad');
  }

  const fill = state === 'ok' ? '#22C55E' : state === 'bad' || state === 'locked' ? '#EF4444' : '#FFD84D';
  const msg = state === 'ok' ? tr('rightPin', lang) : state === 'bad' ? tr('wrongPin', lang) : state === 'locked' ? tr('lockedPin', lang) : '';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

  return (
    <div className="kid" style={{ background: look.bg }}>
      <div className="kid-page">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <Link href="/" className="btn small"><Icon name="back" /> {tr('otherAge', lang)}</Link>
          <span className="pill">{child.name} · {child.age} {tr('years', lang)}</span>
        </div>
        <div className="pinwrap">
          <div className="pinleft">
            <div className="card" style={{ padding: '18px 26px', position: 'relative', maxWidth: 440 }}>
              <p style={{ margin: 0, fontSize: 'clamp(24px, 4cqh, 36px)', lineHeight: 1.1, fontWeight: 800 }}>{tr('enterPin', lang)}</p>
              <p className="sub" style={{ marginTop: 6 }}>{tr('askParent', lang)}</p>
            </div>
            <Mascot char={look.char} expr={state === 'bad' || state === 'locked' ? 'wow' : state === 'ok' ? 'happy' : 'smile'} anim={state === 'ok' ? 'cheer' : state === 'bad' ? null : 'wave'} size="min(320px, 42cqh)" />
          </div>
          <div className="pinright">
            <div className={'row ' + (state === 'bad' || state === 'locked' ? 'shake' : '')} style={{ gap: 16 }} aria-label={`${code.length}/4`}>
              {[0, 1, 2, 3].map((i) => <div key={i} style={{ width: 58, height: 58, borderRadius: '50%', border: '4px solid var(--ink)', background: i < code.length ? fill : '#fff' }} />)}
            </div>
            <p role="status" style={{ margin: 0, minHeight: 32, fontSize: 22, fontWeight: 800, color: state === 'ok' ? 'var(--green)' : '#B91C1C' }}>{msg}</p>
            <div className="keys">
              {keys.map((k, i) => k === '' ? <span key={i} /> : (
                <button key={i} className="btn" aria-label={k === 'del' ? tr('del', lang) : k} onClick={() => press(k)}
                  style={{ borderRadius: 24, background: k === 'del' ? '#FCA5A5' : '#fff', fontSize: k === 'del' ? 24 : 'clamp(32px, 5.5cqh, 44px)', padding: 0, minHeight: 0 }}>
                  {k === 'del' ? tr('del', lang) : k}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .pinwrap { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: center; }
        .pinleft { display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .pinright { display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .keys { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: clamp(56px, 10.5cqh, 90px); gap: clamp(8px, 1.6cqh, 16px); width: min(380px, 100%); }
        @container kid (max-height: 500px) { .pinleft .card { display: none; } }
      `}</style>
    </div>
  );
}
