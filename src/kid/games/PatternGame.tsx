'use client';
import { useEffect, useMemo, useState } from 'react';
import Mascot from '@/components/Mascot';
import { pick, shuffle, starsFor, tr } from '@/lib/client/kid';
import { Blank, Options, QuizLayout, useRounds } from './shared';
import type { GameProps } from '../types';

const COLORS = ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#A855F7', '#F97316'];

// Red, blue, red, blue, ? — pick what comes next.
export default function PatternGame({ game, lang, mascot, onDone, onProgress, setPrompt }: GameProps) {
  const c = game.config;
  const total = c.rounds || 5;
  const colors = c.pool === 'colors' || !Array.isArray(c.pool) || c.pool.length < 3;
  const { round, feedback, answer } = useRounds(total, onProgress, onDone, starsFor);
  const [picked, setPicked] = useState<string | null>(null);

  const q = useMemo(() => {
    const kind: string = pick(c.kinds?.length ? c.kinds : ['AB']);
    const letters = [...new Set(kind.split(''))];
    const nOpt = Math.min(4, c.options || 3);
    const pool: string[] = shuffle<string>(colors ? COLORS : c.pool).slice(0, Math.max(nOpt, letters.length));
    const map: Record<string, string> = {};
    letters.forEach((L, i) => (map[L] = pool[i]));
    const seq: string[] = [];
    while (seq.length < 7) for (const L of kind) seq.push(map[L]);
    const shown = seq.slice(0, Math.min(seq.length - 1, kind.length * 2 + 1));
    const ans = seq[shown.length];
    const opts: string[] = shuffle<string>([...new Set<string>([ans, ...pool])].slice(0, nOpt));
    if (!opts.includes(ans)) opts[0] = ans;
    return { shown, ans, opts };
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPicked(null); setPrompt(tr('whatNext', lang)); }, [q, lang, setPrompt]);
  useEffect(() => { onProgress(0, total); }, [onProgress, total]);

  const item = (v: string, key: any, size = 'clamp(52px, 10cqh, 84px)') => colors
    ? <span key={key} style={{ width: size, height: size, borderRadius: '50%', background: v, border: '4px solid var(--ink)', boxShadow: 'inset 0 -8px 0 rgba(0,0,0,.15)', display: 'inline-block' }} />
    : <Mascot key={key} char={v} anim={null} size={size} />;

  return (
    <QuizLayout mascot={mascot} feedback={feedback} bubble={feedback === 'good' ? tr('right', lang) : tr('tryAgain', lang)}
      board={<div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>{q.shown.map((v, i) => item(v, i))}{feedback === 'good' ? <span className="pop">{item(q.ans, 'a')}</span> : <Blank />}</div>}
      options={<Options options={q.opts.map((o, i) => ({ key: o + i, label: item(o, i, 'clamp(56px, 12cqh, 96px)'), ok: o === q.ans }))} picked={picked} onPick={(o) => { setPicked(o.key); answer(o.ok); }} />} />
  );
}
