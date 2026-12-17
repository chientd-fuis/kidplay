'use client';
import { useCallback, useRef, useState } from 'react';
import Mascot from '@/components/Mascot';
import { E2E, sfx } from '@/lib/client/kid';
import type { Result } from '../types';

export const LETTER_ID: Record<string, string> = { 'Ă': 'a-breve', 'Â': 'a-circ', 'Đ': 'd-stroke', 'Ê': 'e-circ', 'Ô': 'o-circ', 'Ơ': 'o-horn', 'Ư': 'u-horn' };
export const VI_ALPHABET = 'AĂÂBCDĐEÊGHIKLMNOÔƠPQRSTUƯVXY';
export const letterChar = (c: string) => 'letters/' + (LETTER_ID[c] || c.toLowerCase());
export const numberChar = (n: number) => (n >= 0 && n <= 9 ? 'numbers/' + n : null);

// Round bookkeeping shared by quiz-like games: first-try answers count as correct.
export function useRounds(total: number, onProgress: (d: number, t: number) => void, onDone: (r: Result) => void, stars: (c: number, t: number) => number) {
  const [round, setRound] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'good' | 'bad'>('none');
  const correct = useRef(0);
  const missed = useRef(false);
  const lock = useRef(false);
  const answer = useCallback((ok: boolean) => {
    if (lock.current) return;
    if (ok) {
      sfx.good();
      if (!missed.current) correct.current++;
      setFeedback('good');
      lock.current = true;
      setTimeout(() => {
        lock.current = false; missed.current = false; setFeedback('none');
        const next = round + 1;
        onProgress(next, total);
        if (next >= total) onDone({ correct: correct.current, total, stars: stars(correct.current, total) });
        else setRound(next);
      }, 1000);
    } else {
      sfx.bad(); missed.current = true; setFeedback('bad');
      setTimeout(() => setFeedback((f) => (f === 'bad' ? 'none' : f)), 700);
    }
  }, [round, total, onProgress, onDone, stars]);
  return { round, feedback, answer, correct };
}

export function Options({ options, onPick, picked, big = true }: {
  options: { key: string; label?: React.ReactNode; char?: string | null; ok: boolean }[]; onPick: (o: any) => void; picked?: string | null; big?: boolean;
}) {
  return (
    <div className="opts">
      {options.map((o) => (
        <button key={o.key} className="btn opt" data-ok={E2E ? String(o.ok) : undefined} onClick={() => onPick(o)} aria-label={typeof o.label === 'string' ? o.label : o.key}
          style={{ background: picked === o.key ? (o.ok ? '#86EFAC' : '#FCA5A5') : '#fff', fontSize: big ? 'clamp(40px, 9cqh, 68px)' : 'clamp(28px, 6cqh, 44px)' }}>
          {o.char ? <Mascot char={o.char} expr="smile" anim={null} size="88%" /> : o.label}
        </button>
      ))}
      <style>{`.opts { display: flex; flex-direction: column; gap: clamp(8px, 2cqh, 16px); justify-content: center; height: 100%; }
        .opt { min-height: 0; flex: 1; max-height: 120px; border-radius: 28px; padding: 0 10px; }`}</style>
    </div>
  );
}

// Layout used by most quiz games: mascot (left), board (middle), answers (right).
export function QuizLayout({ mascot, feedback, board, options, bubble }: { mascot: string; feedback: string; board: React.ReactNode; options: React.ReactNode; bubble?: string }) {
  return (
    <div className="quiz">
      <div className="qm">
        {feedback !== 'none' && bubble && <div className="card pop" style={{ padding: '8px 16px', fontSize: 24, fontWeight: 800, color: feedback === 'good' ? 'var(--green)' : '#B91C1C', marginBottom: 6, textAlign: 'center' }}>{bubble}</div>}
        <Mascot char={mascot} expr={feedback === 'good' ? 'happy' : feedback === 'bad' ? 'wow' : 'smile'} anim={feedback === 'good' ? 'jump' : 'idle'} size="min(210px, 30cqh)" />
      </div>
      <div className={'card qb ' + (feedback === 'bad' ? 'shake' : '')}>{board}</div>
      <div className="qo">{options}</div>
      <style>{`
        .quiz { height: 100%; display: grid; grid-template-columns: minmax(120px, 20%) minmax(0, 1fr) minmax(150px, 22%); gap: clamp(10px, 2cqw, 22px); align-items: stretch; padding-bottom: 4cqh; }
        .qm { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }
        .qb { border-width: 5px; border-radius: 36px; display: flex; flex-wrap: wrap; align-content: center; align-items: center; justify-content: center; gap: 8px; padding: 18px; overflow: hidden; }
        .qo { min-height: 0; }
        @container kid (max-height: 500px) { .qm { display: none; } .quiz { grid-template-columns: minmax(0, 1fr) minmax(140px, 26%); } }
      `}</style>
    </div>
  );
}

export function Big({ children, color = 'var(--ink)' }: { children: React.ReactNode; color?: string }) {
  return <span style={{ fontSize: 'clamp(44px, 10cqh, 84px)', fontWeight: 800, lineHeight: 1, color, padding: '0 4px' }}>{children}</span>;
}
export function Blank({ w = 1 }: { w?: number }) {
  return <span style={{ display: 'inline-flex', width: `calc(${w} * clamp(70px, 13cqh, 110px))`, height: 'clamp(70px, 13cqh, 110px)', border: '5px dashed var(--ink)', borderRadius: 20, alignItems: 'center', justifyContent: 'center', fontSize: 'clamp(40px, 8cqh, 64px)', fontWeight: 800, color: '#9CA3AF' }}>?</span>;
}
