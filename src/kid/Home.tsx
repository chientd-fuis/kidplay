'use client';
import { useState } from 'react';
import Mascot from '@/components/Mascot';
import Icon, { Star } from '@/components/Icon';
import { bi, Lang, sfx, tr, unlockAudio } from '@/lib/client/kid';
import type { Bundle, GameInfo } from './types';
import { hasLevels } from './levels';

export type CommonProps = {
  age: number; name: string; lang: Lang; setLang: (l: Lang) => void; look: { char: string; bg: string };
  bundle: Bundle; used: number; limit: number; stars: number; onLeave: () => void;
};

const TILE_BG = ['#FEF3C7', '#E0E7FF', '#FCE7F3', '#DCFCE7', '#FFEDD5', '#E0F2FE'];

export function TopBar({ age, name, lang, setLang, look, used, limit, stars, onLeave, children }: CommonProps & { children?: React.ReactNode }) {
  const left = Math.max(0, Math.ceil((limit - used) / 60));
  return (
    <div className="row topbar" style={{ flexWrap: 'wrap', rowGap: 8 }}>
      {children}
      <div className="row hello" style={{ gap: 10, minHeight: 64, padding: '0 20px 0 4px', borderRadius: 999, background: look.bg, border: '4px solid var(--ink)' }}>
        <Mascot char={look.char} expr="wink" anim="idle" size={58} />
        <div style={{ lineHeight: 1.05 }}>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{lang === 'vi' ? `Chào ${name}!` : `Hi ${name}!`}</div>
          <div className="hide-short" style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink-soft)' }}>{age} {tr('years', lang)}</div>
        </div>
      </div>
      <div className="grow" />
      <span className="pill" aria-label="stars"><Star size={28} /> {stars}</span>
      <span className="pill" style={{ fontSize: 19 }}>
        <Icon name="timer" size={24} /> {tr('minutesLeft', lang, { n: left })}
        <span className="bar hide-short" style={{ width: 80, height: 16, borderWidth: 3 }}><i style={{ width: Math.max(0, Math.min(100, ((limit - used) / limit) * 100)) + '%' }} /></span>
      </span>
      <div className="seg" role="group" aria-label="Language">
        <button aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>VI</button>
        <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
      </div>
      <button className="btn round sun" aria-label={tr('home', lang)} onClick={onLeave}><Icon name="home" /></button>
    </div>
  );
}

export default function Home(p: CommonProps & {
  lessonsToday: number; nextLesson: GameInfo | null; progress: Record<string, any>;
  onStart: (g: GameInfo) => void; onMap: () => void;
}) {
  const { lang, bundle } = p;
  const [filter, setFilter] = useState('all');
  const subjects = ['all', ...new Set(bundle.games.map((g) => g.subject))];
  const games = bundle.games.filter((g) => filter === 'all' || g.subject === filter);
  const locked = bundle.settings.learnFirst && bundle.lessons.length > 0 && p.lessonsToday < 1;
  const done = bundle.lessons.filter((l) => p.progress[l.id]?.done);
  const review = done.length ? done[(new Date().getDate()) % done.length] : null;
  const open = (g: GameInfo) => { unlockAudio(); sfx.tap(); p.onStart(g); };

  return (
    <div className="kid" style={{ background: 'var(--cream)' }}>
      <div className="kid-page">
        <TopBar {...p} />
        <div className="homegrid">
          <section aria-label={tr('learn', lang)} className="card learn">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h2 className="zone">{tr('learn', lang)}</h2>
              <span style={{ fontSize: 16, fontWeight: 800, background: 'var(--blue-dark)', color: '#fff', padding: '2px 14px', borderRadius: 999, whiteSpace: 'nowrap' }}>
                {tr('todayLessons', lang, { a: Math.min(p.lessonsToday, 2), b: 2 })}
              </span>
            </div>
            {p.nextLesson ? (
              <button className="lesson" onClick={() => open(p.nextLesson!)}>
                <Mascot char={p.nextLesson.thumb} expr="happy" anim="idle" size={96} />
                <span style={{ minWidth: 0, textAlign: 'left' }}>
                  <span className="tag">{tr('newLesson', lang)} · {bi(p.nextLesson.unit || undefined, lang)}</span>
                  <span className="ltitle">{bi(p.nextLesson.title, lang)}</span>
                </span>
              </button>
            ) : (
              <div className="lesson" style={{ cursor: 'default' }}><Mascot char="heroes/star-kid" expr="happy" anim="cheer" size={96} /><span className="ltitle">{tr('allDone', lang)}</span></div>
            )}
            {review && (
              <button className="lesson soft" onClick={() => open(review)}>
                <Mascot char={review.thumb} expr="smile" anim={null} size={70} />
                <span style={{ minWidth: 0, textAlign: 'left', flex: 1 }}>
                  <span className="tag">{tr('review', lang)}</span>
                  <span className="ltitle" style={{ fontSize: 21 }}>{bi(review.title, lang)}</span>
                </span>
                <span className="row" style={{ gap: 0 }}>{[1, 2, 3].map((i) => <Star key={i} size={20} filled={i <= (p.progress[review.id]?.stars || 0)} />)}</span>
              </button>
            )}
            <div className="grow" />
            <div className="row" style={{ gap: 10 }}>
              <button className="btn small" onClick={p.onMap} aria-label={tr('learnMap', lang)}><Icon name="map" /></button>
              <button className="btn sun grow" disabled={!p.nextLesson} onClick={() => p.nextLesson && open(p.nextLesson)}>{tr('continueLearn', lang)} <Icon name="next" /></button>
            </div>
          </section>

          <section aria-label={tr('play', lang)} className="card playz">
            <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <h2 className="zone" style={{ color: '#14532D' }}>{tr('play', lang)}</h2>
              <div className="row fchips" style={{ gap: 6 }}>
                {subjects.map((s) => (
                  <button key={s} className="fchip" aria-pressed={filter === s} onClick={() => setFilter(s)}>{tr(s as any, lang)}</button>
                ))}
              </div>
            </div>
            <div className="tiles">
              {games.map((g, i) => (
                <button key={g.id} className="tile" onClick={() => !locked && open(g)} aria-disabled={locked}>
                  <span className="tbg" style={{ background: TILE_BG[i % TILE_BG.length] }} />
                  <Mascot char={g.thumb} expr="smile" anim={null} size="62%" style={{ position: 'relative' }} />
                  <span className="tname">{bi(g.title, lang)}</span>
                  {g.parentMade && <span className="badge">{tr('parentMade', lang)}</span>}
                  {hasLevels(g) && <span className="lvl">{lang === 'vi' ? 'Màn' : 'Lv'} {p.progress[g.id]?.level || 1}</span>}
                </button>
              ))}
            </div>
            {locked && (
              <div className="lockover"><Icon name="lock" size={40} /><span>{tr('learnFirst', lang)}</span></div>
            )}
          </section>
        </div>
      </div>
      <style>{`
        .homegrid { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(280px, 36%) minmax(0, 1fr); gap: clamp(12px, 2cqw, 24px); }
        .zone { margin: 0; font-size: clamp(32px, 5cqh, 44px); line-height: 1; font-weight: 800; }
        .learn { background: var(--blue); color: #fff; padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; min-height: 0; }
        .learn .zone { color: #fff; text-shadow: 0 3px 0 var(--blue-dark); }
        .lesson { display: flex; align-items: center; gap: 12px; width: 100%; background: #fff; color: var(--ink); border: 4px solid var(--ink); border-radius: 24px; padding: 10px 14px; text-align: left; }
        .lesson.soft { background: #DBEAFE; padding: 6px 14px; }
        .lesson .tag { display: block; font-size: 14px; font-weight: 800; color: #1D4ED8; text-transform: uppercase; }
        .lesson .ltitle { display: block; font-size: clamp(20px, 3.2cqh, 26px); line-height: 1.1; font-weight: 800; }
        .playz { position: relative; background: var(--green-bg); padding: 18px 20px; display: flex; flex-direction: column; gap: 12px; min-height: 0; }
        .fchips { flex-wrap: nowrap; overflow-x: auto; max-width: 100%; scrollbar-width: none; }
        .fchip { flex: none; min-height: 44px; padding: 0 16px; border-radius: 999px; border: 3px solid var(--ink); background: #fff; font-weight: 800; font-size: 17px; }
        .fchip[aria-pressed="true"] { background: var(--ink); color: #fff; }
        .tiles { flex: 1; min-height: 0; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr)); grid-auto-rows: minmax(190px, 1fr); gap: 14px; padding: 2px 2px 10px; }
        .tile { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; background: #fff; border: 4px solid var(--ink); border-radius: 24px; box-shadow: 0 6px 0 #14532D; padding: 8px 8px 12px; overflow: hidden; }
        .tile:active { transform: translateY(4px); box-shadow: 0 2px 0 #14532D; }
        .tile .tbg { position: absolute; inset: 0 0 44% 0; }
        .tile .tname { position: relative; font-size: clamp(18px, 2.6cqh, 22px); font-weight: 800; line-height: 1.1; text-align: center; }
        .tile .lvl { position: absolute; top: 8px; right: 8px; font-size: 14px; font-weight: 800; background: var(--blue); color: #fff; border: 2px solid var(--ink); border-radius: 999px; padding: 0 10px; }
        .tile .badge { position: absolute; top: 8px; left: 8px; font-size: 13px; font-weight: 800; background: var(--ink); color: var(--sun); border-radius: 999px; padding: 2px 10px; }
        .lockover { position: absolute; inset: 0; border-radius: 24px; background: rgba(59,42,32,.72); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; font-size: 26px; font-weight: 800; text-align: center; padding: 24px; }
        @container kid (max-height: 500px) {
          .homegrid { grid-template-columns: minmax(200px, 30%) minmax(0, 1fr); gap: 10px; }
          .learn, .playz { padding: 10px 12px; gap: 8px; border-radius: 22px; box-shadow: 0 5px 0 var(--ink); }
          .zone { font-size: 32px; }
          .lesson { padding: 6px 10px; border-radius: 18px; gap: 8px; }
          .lesson .mascot { width: 64px !important; height: 64px !important; }
          .lesson .tag, .lesson.soft { display: none; }
          .lesson .ltitle { font-size: 21px; }
          .fchip { min-height: 40px; padding: 0 12px; font-size: 16px; border-width: 3px; }
          .tiles { grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr)); grid-auto-rows: minmax(150px, 1fr); gap: 10px; }
          .tile { border-radius: 18px; border-width: 3px; }
          .tile .tname { font-size: 18px; }
          .learn .btn { white-space: nowrap; font-size: 18px; padding: 0 14px; }
        }
      `}</style>
    </div>
  );
}
