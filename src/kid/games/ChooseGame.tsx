'use client';
import { useEffect, useMemo, useState } from 'react';
import Mascot from '@/components/Mascot';
import { bi, E2E, pick, shuffle, starsFor, tr } from '@/lib/client/kid';
import { letterChar, numberChar, Options, QuizLayout, useRounds, VI_ALPHABET } from './shared';
import type { GameProps } from '../types';

// "Tap the right one". Built-in: find a letter or a number. Parents can also write their own
// rounds: { prompt: {vi,en}, options: [{ text | char, correct }] }.
export default function ChooseGame({ game, lang, mascot, onDone, onProgress, setPrompt }: GameProps) {
  const c = game.config;
  const custom: any[] = Array.isArray(c.rounds) ? c.rounds : [];
  const total = custom.length || c.rounds || 6;
  const { round, feedback, answer } = useRounds(total, onProgress, onDone, starsFor);
  const [picked, setPicked] = useState<string | null>(null);

  const q = useMemo((): { prompt: string; show: React.ReactNode; options: { key: string; label?: string; char?: string | null; ok: boolean }[] } => {
    if (custom.length) {
      const r = custom[round];
      return {
        prompt: bi(r.prompt, lang), show: r.image ? <Mascot char={r.image} anim="idle" size="min(260px, 40cqh)" /> : null,
        options: shuffle<any>((r.options || []).map((o: any, i: number) => ({ key: String(i), label: o.text ? bi(typeof o.text === 'string' ? { vi: o.text, en: o.text } : o.text, lang) : undefined, char: o.char || null, ok: !!o.correct }))),
      };
    }
    const n = Math.min(4, c.options || 3);
    if (c.auto === 'number') {
      const max = c.max || 10;
      const all = shuffle(Array.from({ length: max + 1 }, (_, i) => i)).slice(0, n);
      const target = pick(all);
      return {
        prompt: tr('findNumber', lang, { x: target }), show: <span style={{ fontSize: 'clamp(30px, 6cqh, 50px)', fontWeight: 800 }}>{tr('findNumber', lang, { x: '' })}</span>,
        options: all.map((v) => ({ key: String(v), label: String(v), char: numberChar(v), ok: v === target })),
      };
    }
    const letters = [...(c.letters || VI_ALPHABET)];
    const pool = letters.length >= n ? letters : [...new Set([...letters, ...VI_ALPHABET])];
    const target = pick(letters);
    const others = shuffle(pool.filter((x) => x !== target)).slice(0, n - 1);
    const all = shuffle([target, ...others]);
    return {
      prompt: tr('findLetter', lang, { x: target }), show: null,
      options: all.map((v) => ({ key: v, label: v, char: letterChar(v), ok: v === target })),
    };
  }, [round, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPicked(null); setPrompt(q.prompt); }, [q, setPrompt]);
  useEffect(() => { onProgress(0, total); }, [onProgress, total]);

  // Characters as big tappable cards across the board.
  const tiles = q.options.some((o: any) => o.char);
  return tiles ? (
    <div style={{ height: '100%', display: 'grid', gridTemplateColumns: `minmax(120px, 20%) repeat(${q.options.length}, minmax(0, 1fr))`, gap: 'clamp(10px, 2cqw, 22px)', alignItems: 'center', paddingBottom: '4cqh' }}>
      <Mascot char={mascot} expr={feedback === 'good' ? 'happy' : feedback === 'bad' ? 'wow' : 'smile'} anim={feedback === 'good' ? 'jump' : 'idle'} size="min(200px, 30cqh)" />
      {q.options.map((o: any) => (
        <button key={o.key} data-ok={E2E ? String(o.ok) : undefined} onClick={() => { setPicked(o.key); answer(o.ok); }} className={'card ' + (picked === o.key && !o.ok ? 'shake' : '')} aria-label={o.label || o.key}
          style={{ height: '80%', background: picked === o.key ? (o.ok ? '#BBF7D0' : '#FECACA') : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 }}>
          {o.char ? <Mascot char={o.char} expr={picked === o.key && o.ok ? 'happy' : 'smile'} anim={picked === o.key && o.ok ? 'cheer' : null} size="95%" /> : <span style={{ fontSize: 60, fontWeight: 800 }}>{o.label}</span>}
        </button>
      ))}
    </div>
  ) : (
    <QuizLayout mascot={mascot} feedback={feedback} bubble={feedback === 'good' ? tr('right', lang) : tr('tryAgain', lang)}
      board={q.show || <span style={{ fontSize: 40, fontWeight: 800, textAlign: 'center' }}>{q.prompt}</span>}
      options={<Options options={q.options} picked={picked} big={false} onPick={(o) => { setPicked(o.key); answer(o.ok); }} />} />
  );
}

