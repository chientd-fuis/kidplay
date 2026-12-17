'use client';
import { useEffect, useMemo, useState } from 'react';
import Mascot from '@/components/Mascot';
import { bi, CHAR_NAMES, pick, rand, shuffle, starsFor, tr } from '@/lib/client/kid';
import { Options, QuizLayout, useRounds } from './shared';
import type { GameProps } from '../types';

// Count the characters, tap the number.
export default function CountGame({ game, lang, mascot, onDone, onProgress, setPrompt }: GameProps) {
  const c = game.config;
  const total = c.rounds || 5;
  const items: string[] = c.items?.length ? c.items : ['fruits/apple'];
  const { round, feedback, answer } = useRounds(total, onProgress, onDone, starsFor);
  const [picked, setPicked] = useState<string | null>(null);

  const q = useMemo(() => {
    const lo = Math.max(0, Math.min(c.min ?? 1, c.max ?? 5)), hi = Math.max(1, c.max ?? 5, lo);
    const n = rand(lo, hi);
    const ch = pick(items);
    const opts = new Set([n]);
    while (opts.size < Math.min(c.options || 3, 4)) { const d = n + pick([-2, -1, 1, 2]); if (d >= 0) opts.add(d); }
    return { n, ch, options: shuffle([...opts]).map((v) => ({ key: String(v), label: String(v), ok: v === n })) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  useEffect(() => { setPicked(null); setPrompt(tr('howMany', lang, { x: bi(CHAR_NAMES[q.ch] || { vi: tr('things', 'vi'), en: tr('things', 'en') }, lang) })); }, [q, lang, setPrompt]);
  useEffect(() => { onProgress(0, total); }, [onProgress, total]);

  const size = q.n <= 3 ? 'clamp(90px, 20cqh, 150px)' : q.n <= 6 ? 'clamp(80px, 16cqh, 124px)' : 'clamp(64px, 12cqh, 96px)';
  return (
    <QuizLayout mascot={mascot} feedback={feedback} bubble={feedback === 'good' ? `${tr('right', lang)} ${q.n}` : tr('tryAgain', lang)}
      board={Array.from({ length: q.n }, (_, i) => <Mascot key={round + '-' + i} char={q.ch} expr={feedback === 'good' ? 'happy' : 'smile'} anim={feedback === 'good' ? 'jump' : null} size={size} />)}
      options={<Options options={q.options} picked={picked} onPick={(o) => { setPicked(o.key); answer(o.ok); }} />} />
  );
}
