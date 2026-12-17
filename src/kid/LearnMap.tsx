'use client';
import Mascot from '@/components/Mascot';
import Icon, { Star } from '@/components/Icon';
import { TopBar, CommonProps } from './Home';
import { bi, sfx, tr } from '@/lib/client/kid';
import type { GameInfo } from './types';

const SUBJECT_COLOR: Record<string, string> = { math: '#2563EB', reading: '#DB2777', writing: '#B45309', drawing: '#15803D', logic: '#7C3AED' };

// Lessons in order, grouped by unit. Done lessons are green with their stars; the next one
// waits with the mascot standing on it; later ones stay locked.
export default function LearnMap(p: CommonProps & { progress: Record<string, any>; nextLesson: GameInfo | null; onStart: (g: GameInfo) => void; onBack: () => void }) {
  const { lang, bundle } = p;
  const units: { name: string; items: GameInfo[] }[] = [];
  for (const l of bundle.lessons) {
    const name = bi(l.unit || undefined, lang) || '—';
    const last = units[units.length - 1];
    if (last && last.name === name) last.items.push(l); else units.push({ name, items: [l] });
  }
  let n = 0;
  return (
    <div className="kid" style={{ background: '#BAE6FD' }}>
      <div className="kid-page">
        <TopBar {...p}>
          <button className="btn round" aria-label={tr('home', lang)} onClick={p.onBack}><Icon name="back" /></button>
        </TopBar>
        <h1 style={{ fontSize: 34 }}>{tr('learnMap', lang)}</h1>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 20 }}>
          {units.map((u, ui) => (
            <div key={ui} className="card" style={{ background: '#BBF7D0', padding: '12px 18px' }}>
              <div style={{ display: 'inline-block', fontSize: 18, fontWeight: 800, background: 'var(--ink)', color: 'var(--sun)', borderRadius: 999, padding: '2px 16px', marginBottom: 8 }}>{u.name}</div>
              <div className="row" style={{ flexWrap: 'wrap', gap: 18, alignItems: 'flex-end' }}>
                {u.items.map((l) => {
                  n++;
                  const done = !!p.progress[l.id]?.done;
                  const isNext = p.nextLesson?.id === l.id;
                  const open = done || isNext;
                  return (
                    <div key={l.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 150 }}>
                      {isNext ? <Mascot char={p.look.char} expr="happy" anim="jump" size={80} /> : <div style={{ height: 80 }} />}
                      <button
                        onClick={() => { if (open) { sfx.tap(); p.onStart(l); } }}
                        aria-label={bi(l.title, lang)}
                        aria-disabled={!open}
                        style={{ width: isNext ? 100 : 84, height: isNext ? 100 : 84, borderRadius: '50%', border: '4px solid var(--ink)',
                          background: done ? 'var(--green)' : isNext ? 'var(--sun)' : '#E5E7EB', color: done ? '#fff' : 'var(--ink)',
                          boxShadow: '0 6px 0 var(--ink)', fontSize: 34, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {open ? n : <Icon name="lock" color="#4B5563" />}
                      </button>
                      <span className="row" style={{ gap: 0, height: 20 }}>{done && [1, 2, 3].map((i) => <Star key={i} size={18} filled={i <= (p.progress[l.id]?.stars || 0)} />)}</span>
                      <span style={{ fontSize: 16, fontWeight: 800, textAlign: 'center', lineHeight: 1.1, color: SUBJECT_COLOR[l.subject] || 'var(--ink)' }}>{bi(l.title, lang)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
