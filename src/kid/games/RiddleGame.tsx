'use client';
import { useEffect, useMemo, useState } from 'react';
import Mascot from '@/components/Mascot';
import { E2E, shuffle, starsFor } from '@/lib/client/kid';
import type { GameProps } from '../types';
import { Riddle, RIDDLES } from '../riddles';
import { useRounds } from './shared';

const kindOf = (c: string) => c.split('/')[0];

// Câu đố dân gian: the riddle is read aloud, the child picks one of four pictures.
export default function RiddleGame({ game, lang, mascot, onDone, onProgress, setPrompt, say }: GameProps) {
  const c = game.config;
  const set: Riddle[] = useMemo(() => {
    const kinds: string[] = c.kinds?.length ? c.kinds : ['animals', 'fruits', 'objects'];
    const maxD = c.hard ? 2 : 1;
    let r = RIDDLES.filter((x) => kinds.includes(kindOf(x.a)) && x.d <= maxD);
    if (r.length < 4) r = RIDDLES.filter((x) => kinds.includes(kindOf(x.a)));
    return r;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const total = Math.max(3, Math.min(12, c.rounds || 5));
  const nOpt = Math.max(2, Math.min(4, c.options || 4));
  const { round, feedback, answer } = useRounds(total, onProgress, onDone, starsFor);
  const [picked, setPicked] = useState<string | null>(null);
  // Different answers first: with many riddles per animal, a game should not ask about the cat twice.
  const order = useMemo(() => {
    const o: Riddle[] = [];
    while (o.length < total) {
      const seen = new Set<string>(), first: Riddle[] = [], later: Riddle[] = [];
      for (const r of shuffle(set)) (seen.has(r.a) ? later : (seen.add(r.a), first)).push(r);
      o.push(...first, ...later);
    }
    return o;
  }, [set, total]);

  const q = useMemo(() => {
    const r = order[round];
    const answers = [...new Set(RIDDLES.map((x) => x.a))].filter((a) => a !== r.a);
    // Later levels: the other answers are from the same group (four animals), so the clues matter more.
    let others = shuffle(answers.filter((a) => !c.sameKind || kindOf(a) === kindOf(r.a)));
    if (others.length < nOpt - 1) others = shuffle(answers);
    return { r, options: shuffle([r.a, ...others.slice(0, nOpt - 1)]) };
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  const nameOf = (a: string) => RIDDLES.find((x) => x.a === a)?.name || '';
  useEffect(() => {
    setPicked(null);
    setPrompt(`Câu đố số ${round + 1}`, 'Đố bé: ' + q.r.q.join(', '));
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (a: string) => {
    if (feedback === 'good') return;
    setPicked(a);
    const ok = a === q.r.a;
    answer(ok);
    say(ok ? `Đúng rồi! Là ${q.r.name}!` : `Chưa đúng, đó là ${nameOf(a)}. Bé nghe lại nhé!`);
  };
  const solved = feedback === 'good';

  return (
    <div className="rdg">
      <div className={'card rdb ' + (feedback === 'bad' ? 'shake' : '')}>
        <div className="rdq">
          {q.r.q.map((line, i) => <span key={i}>{line}</span>)}
        </div>
        <div className="rdm"><Mascot char={solved ? q.r.a : mascot} expr={solved ? 'happy' : 'wink'} anim={solved ? 'jump' : 'idle'} size="100%" /></div>
      </div>
      <div className="rdo">
        {q.options.map((a) => {
          const ok = a === q.r.a;
          const state = picked === a ? (ok ? 'good' : feedback === 'bad' ? 'bad' : '') : '';
          return (
            <button key={a + round} className={'btn rdopt ' + state} onClick={() => pick(a)} data-ok={E2E ? String(ok) : undefined} aria-label={nameOf(a)}>
              <Mascot char={a} expr={state === 'good' ? 'happy' : 'smile'} anim={null} size="68%" />
              <span>{nameOf(a)}</span>
            </button>
          );
        })}
      </div>
      <style>{`
        .rdg { height: 100%; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: clamp(10px, 2cqw, 22px); padding-bottom: 3cqh; }
        .rdb { position: relative; border-width: 5px; border-radius: 36px; background: #FFFBEB; display: flex; align-items: center; padding: clamp(12px, 3cqh, 28px); min-height: 0; overflow: hidden; }
        .rdq { display: flex; flex-direction: column; gap: clamp(2px, 1cqh, 10px); font-weight: 800; font-size: clamp(20px, 5.6cqh, 40px); line-height: 1.2; color: #7C2D12; z-index: 1; max-width: 78%; }
        .rdm { position: absolute; right: 2%; bottom: 2%; width: min(32%, 38cqh); aspect-ratio: 1; }
        .rdo { display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: minmax(0, 1fr); gap: clamp(8px, 1.6cqw, 16px); min-height: 0; }
        .rdopt { height: auto; min-height: 0; border-radius: 26px; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0; padding: 4px; }
        .rdopt span { font-size: clamp(14px, 3.4cqh, 22px); font-weight: 800; line-height: 1.1; }
        .rdopt.good { background: #BBF7D0; } .rdopt.bad { background: #FECACA; }
      `}</style>
    </div>
  );
}
