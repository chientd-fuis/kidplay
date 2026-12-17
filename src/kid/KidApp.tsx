'use client';
// The whole area of one child is a single page: after the PIN it downloads one bundle
// (games, lessons, settings) and every character, then plays without talking to the server
// except small result reports. This is what keeps games from lagging.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import PinPad from './PinPad';
import Home from './Home';
import LearnMap from './LearnMap';
import GameHost from './GameHost';
import Reward from './Reward';
import Mascot from '@/components/Mascot';
import CuteLoader from '@/components/CuteLoader';
import { hasLevels, LEVEL_CHARS, levelConfig, MAX_LEVEL, PASS_STARS } from './levels';
import { useLang, useServiceWorker } from '@/components/useLang';
import { AGE_LOOK, charUrl, charsInConfig, goLandscape, loadSvg, preload, speak, tr, unlockAudio, Expr } from '@/lib/client/kid';
import type { Bundle, GameInfo, Result } from './types';

type Phase = 'pin' | 'loading' | 'home' | 'map' | 'game' | 'reward' | 'timeup' | 'closed' | 'error';
const EYE_REST_EVERY = 15 * 60;

export type ChildInfo = { id: string; name: string; avatar: string; age: number; hasPin: boolean };

export default function KidApp({ child, unlocked }: { child: ChildInfo; unlocked: boolean }) {
  const age = child.age, hasPin = child.hasPin;
  const router = useRouter();
  const [lang, setLang] = useLang();
  const [phase, setPhase] = useState<Phase>(unlocked || !hasPin ? 'loading' : 'pin');
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [pct, setPct] = useState(0);
  const [current, setCurrent] = useState<GameInfo | null>(null);
  const [playing, setPlaying] = useState<GameInfo | null>(null); // current with this level's config
  const [level, setLevel] = useState(0); // 0 = no levels (lessons, drawing)
  const [result, setResult] = useState<Result | null>(null);
  const [used, setUsed] = useState(0); // seconds today, server total + this visit
  const [stars, setStars] = useState(0);
  const [doneToday, setDoneToday] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<Record<string, { stars: number; done: boolean; level?: number }>>({});
  const [restEyes, setRestEyes] = useState(false);
  const queue = useRef<any[]>([]);
  const pending = useRef(0);
  const look = { char: child.avatar, bg: (AGE_LOOK[age] || AGE_LOOK[5]).bg };
  useServiceWorker();

  // ---------------------------------------------------------------- reporting (batched)
  const currentRef = useRef<GameInfo | null>(null);
  currentRef.current = current;
  const flush = useCallback((beacon = false) => {
    if (pending.current > 0) { queue.current.push({ kind: 'time', seconds: pending.current, gameId: currentRef.current?.id }); pending.current = 0; }
    if (!queue.current.length) return;
    const items = queue.current.splice(0);
    const payload = JSON.stringify({ items });
    if (beacon && navigator.sendBeacon) navigator.sendBeacon('/api/kid/session', new Blob([payload], { type: 'application/json' }));
    else fetch('/api/kid/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: payload, keepalive: true }).catch(() => { queue.current.unshift(...items); });
  }, []);

  useEffect(() => {
    const onHide = () => flush(true);
    const onVis = () => { if (document.visibilityState === 'hidden') onHide(); };
    const onTouch = () => { unlockAudio(); goLandscape(); }; // iOS: sound only works after the first touch; Android: lock sideways
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pointerdown', onTouch, { once: true });
    return () => { window.removeEventListener('pagehide', onHide); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pointerdown', onTouch); };
  }, [flush]);

  // ---------------------------------------------------------------- loading once
  useEffect(() => {
    if (phase !== 'loading') return;
    let live = true;
    (async () => {
      if (!unlocked && !hasPin) await fetch(`/api/kids/${child.id}/unlock`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"pin":""}' });
      const r = await fetch(`/api/kids/${child.id}/bundle`, { cache: 'no-store' });
      if (r.status === 401) { live && setPhase('pin'); return; }
      if (!r.ok) { live && setPhase('error'); return; }
      const b: Bundle = await r.json();
      try { if (!localStorage.getItem('kp_lang')) setLang(b.settings.lang); } catch {}
      const chars = new Set<string>([look.char, 'heroes/star-kid', 'animals/cat']);
      [...b.games, ...b.lessons].forEach((g) => { chars.add(g.thumb); charsInConfig(g.config).forEach((c) => chars.add(c)); });
      if (b.games.some(hasLevels)) LEVEL_CHARS.forEach((c) => chars.add(c)); // new themes in later levels
      const exprs: Expr[] = ['smile', 'happy', 'wow', 'wink'];
      const urls = new Set<string>();
      chars.forEach((c) => exprs.forEach((e) => urls.add(charUrl(c, e))));
      const tasks: (() => Promise<any>)[] = [...urls].map((u) => () => loadSvg(u));
      tasks.push(() => import('./Reward3D'), () => import('./games'), () => document.fonts?.ready);
      await preload(tasks, (d, t) => live && setPct(Math.round((d / t) * 100)));
      if (!live) return;
      setBundle(b);
      setUsed(b.usedSeconds);
      setStars(b.starsToday);
      setProgress(b.progress);
      const inHours = b.now >= b.settings.from && b.now < b.settings.to;
      setPhase(!inHours ? 'closed' : b.usedSeconds >= b.settings.dailyLimitMinutes * 60 ? 'timeup' : 'home');
    })().catch(() => live && setPhase('error'));
    return () => { live = false; };
  }, [phase, child.id, hasPin, unlocked, look.char, setLang]);

  // ---------------------------------------------------------------- play clock
  const active = phase === 'home' || phase === 'map' || phase === 'game' || phase === 'reward';
  useEffect(() => {
    if (!active || restEyes) return;
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      pending.current += 1;
      setUsed((u) => {
        const n = u + 1;
        if (n % EYE_REST_EVERY === 0) setRestEyes(true);
        return n;
      });
      if (pending.current >= 60) flush();
    }, 1000);
    return () => clearInterval(id);
  }, [active, restEyes, flush]);

  const limit = (bundle?.settings.dailyLimitMinutes || 30) * 60;
  useEffect(() => {
    if (bundle && used >= limit && (phase === 'home' || phase === 'map' || phase === 'reward')) { flush(); setPhase('timeup'); }
  }, [used, limit, phase, bundle, flush]);

  // ---------------------------------------------------------------- navigation
  // A play game starts at the child's open level, with that level's (random) setup.
  const start = (g: GameInfo, at?: number) => {
    const lv = hasLevels(g) ? at || progress[g.id]?.level || 1 : 0;
    setCurrent(g); setLevel(lv); setPlaying(lv ? { ...g, config: levelConfig(g, lv) } : g);
    setResult(null); setPhase('game');
  };
  const finish = (r: Result) => {
    if (!current) return;
    queue.current.push({ gameId: current.id, kind: current.kind, seconds: 0, stars: r.stars, correct: r.correct, total: r.total, level: level || undefined });
    flush();
    setStars((s) => s + r.stars);
    if (level && r.stars >= PASS_STARS) {
      const next = Math.min(MAX_LEVEL, level + 1);
      setProgress((p) => ({ ...p, [current.id]: { stars: Math.max(r.stars, p[current.id]?.stars || 0), done: false, level: Math.max(next, p[current.id]?.level || 1) } }));
    }
    if (current.kind === 'lesson') {
      setDoneToday((d) => new Set(d).add(current.id));
      setProgress((p) => ({ ...p, [current.id]: { stars: Math.max(r.stars, p[current.id]?.stars || 0), done: true } }));
    }
    setResult(r);
    setPhase('reward');
  };
  const goHome = () => { setCurrent(null); setPhase(used >= limit ? 'timeup' : 'home'); };
  const leave = async () => { flush(); await fetch('/api/kid/logout', { method: 'POST' }).catch(() => {}); router.push('/'); };

  const nextLesson = useMemo(() => bundle?.lessons.find((l) => !progress[l.id]?.done) || null, [bundle, progress]);
  const lessonsToday = (bundle?.lessonsDoneToday || 0) + doneToday.size;
  const say = useCallback((t: string) => speak(t, lang), [lang]);

  // ---------------------------------------------------------------- screens
  if (phase === 'pin') return <PinPad child={child} lang={lang} onOk={() => setPhase('loading')} />;

  if (phase === 'loading' || (!bundle && phase !== 'error')) {
    return <CuteLoader upright={false} pct={pct} char={look.char} text={tr('loading', lang)} />;
  }
  if (!bundle) {
    return (
      <div className="kid" style={{ background: look.bg }}>
        <div className="kid-page" style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Mascot char={look.char} expr="wow" anim="idle" size={220} />
          <h1>{lang === 'vi' ? 'Ối, chưa tải được!' : 'Oops, could not load!'}</h1>
          <button className="btn sun" onClick={() => setPhase('loading')}>{lang === 'vi' ? 'Thử lại' : 'Try again'}</button>
        </div>
      </div>
    );
  }

  const common = { age, name: child.name, lang, setLang, look, bundle, used, limit, stars, onLeave: leave };
  return (
    <>
      {phase === 'home' && <Home {...common} lessonsToday={lessonsToday} nextLesson={nextLesson} progress={progress} onStart={start} onMap={() => setPhase('map')} />}
      {phase === 'map' && <LearnMap {...common} progress={progress} nextLesson={nextLesson} onStart={start} onBack={() => setPhase('home')} />}
      {phase === 'game' && current && playing && <GameHost game={playing} level={level} lang={lang} mascot={look.char} stars={stars} say={say} onDone={finish} onExit={goHome} />}
      {phase === 'reward' && current && result && (
        <Reward lang={lang} game={current} result={result} level={level} passed={result.stars >= PASS_STARS}
          onAgain={() => start(current, level || undefined)} onHome={goHome}
          onNext={current.kind === 'lesson' ? (nextLesson ? () => start(nextLesson) : null)
            : level && result.stars >= PASS_STARS && level < MAX_LEVEL ? () => start(current, level + 1) : null} say={say} />
      )}
      {(phase === 'timeup' || phase === 'closed') && (
        <div className="kid" style={{ background: '#1E3A8A', color: '#fff' }}>
          <div className="kid-page" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <Mascot char={look.char} expr="happy" anim="sleep" size="min(300px, 45cqh)" />
            <h1 style={{ color: '#fff' }}>{phase === 'timeup' ? tr('timeUp', lang) : tr('closedHours', lang)}</h1>
            <p className="sub" style={{ color: '#DBEAFE' }}>{phase === 'timeup' ? tr('seeTomorrow', lang) : tr('openAt', lang, { t: bundle.settings.from })}</p>
            <button className="btn sun" onClick={leave}>{tr('home', lang)}</button>
          </div>
        </div>
      )}
      {restEyes && (
        <div className="kid" style={{ background: 'rgba(30,58,138,.92)', zIndex: 40, color: '#fff' }}>
          <div className="kid-page" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <Mascot char={look.char} expr="happy" anim="sleep" size="min(280px, 40cqh)" />
            <h1 style={{ color: '#fff' }}>{tr('restEyes', lang)}</h1>
            <RestButton lang={lang} onDone={() => setRestEyes(false)} />
          </div>
        </div>
      )}
    </>
  );
}

// The OK button appears after 20 seconds of rest.
function RestButton({ lang, onDone }: { lang: 'vi' | 'en'; onDone: () => void }) {
  const [left, setLeft] = useState(20);
  useEffect(() => { const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000); return () => clearInterval(id); }, []);
  return left > 0 ? <p className="sub" style={{ color: '#DBEAFE', fontSize: 40 }}>{left}</p> : <button className="btn sun" onClick={onDone}>{tr('ok', lang)}</button>;
}
