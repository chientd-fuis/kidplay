'use client';
import { useEffect, useMemo, useState } from 'react';
import Mascot from '@/components/Mascot';
import { CHAR_NAMES, E2E, shuffle, starsFor } from '@/lib/client/kid';
import type { GameProps } from '../types';
import { useRounds } from './shared';

export const SHADOW_POOL = [
  'animals/cat', 'animals/dog', 'animals/bunny', 'animals/bear', 'animals/pig', 'animals/chick', 'animals/frog', 'animals/panda', 'animals/fox', 'animals/lion',
  'fruits/apple', 'fruits/banana', 'fruits/pineapple', 'fruits/grape', 'fruits/strawberry', 'fruits/watermelon', 'fruits/pear',
  'objects/umbrella', 'objects/clock', 'objects/pencil', 'objects/backpack', 'objects/ball', 'objects/mug', 'objects/milk',
];
const kindOf = (c: string) => c.split('/')[0];

// A character's shadow: the same drawing, all dark.
export function Shadow({ char, mirror, show = false, size = '82%' }: { char: string; mirror?: boolean; show?: boolean; size?: string }) {
  return (
    <Mascot char={char} expr={show ? 'happy' : 'smile'} anim={show ? 'jump' : null} size={size}
      style={{ filter: show ? 'none' : 'brightness(0)', opacity: show ? 1 : 0.8, transform: mirror && !show ? 'scaleX(-1)' : undefined, transition: 'filter .4s, opacity .4s' }} />
  );
}

// "Bóng của ai?": find the shadow that belongs to the picture (or, every other round later on, the picture for the shadow).
export default function ShadowGame({ game, lang, onDone, onProgress, setPrompt }: GameProps) {
  const c = game.config;
  const pool: string[] = c.pool?.length >= 4 ? c.pool : SHADOW_POOL;
  const total = Math.max(3, Math.min(12, c.rounds || 6));
  const nOpt = Math.max(2, Math.min(4, c.options || 3));
  const { round, feedback, answer } = useRounds(total, onProgress, onDone, starsFor);
  const [picked, setPicked] = useState<string | null>(null);
  const order = useMemo(() => { const o: string[] = []; while (o.length < total) o.push(...shuffle(pool)); return o; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const q = useMemo(() => {
    const target = order[round];
    // Harder levels: the wrong answers come from the same group (animals with animals), so shapes look alike.
    let others = shuffle(pool.filter((p) => p !== target && (!c.sameKind || kindOf(p) === kindOf(target))));
    if (others.length < nOpt - 1) others = [...others, ...shuffle(pool.filter((p) => p !== target && !others.includes(p)))];
    return { target, reverse: !!c.reverse && round % 2 === 1, options: shuffle([target, ...others.slice(0, nOpt - 1)]) };
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  const name = CHAR_NAMES[q.target]?.[lang] || '';
  useEffect(() => {
    setPicked(null);
    if (lang === 'vi') setPrompt(q.reverse ? `Câu ${round + 1}: Bóng này là của ai?` : `Câu ${round + 1}: Bóng nào là của ${name}?`, q.reverse ? 'Bóng này là của ai?' : `Bóng nào là của ${name}?`);
    else setPrompt(q.reverse ? `${round + 1}. Whose shadow is this?` : `${round + 1}. Which shadow belongs to the ${name.replace(/s$/, '')}?`);
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (o: string) => {
    if (feedback === 'good') return;
    setPicked(o);
    answer(o === q.target);
  };
  const solved = feedback === 'good';
  const cols = q.options.length === 4 ? 2 : q.options.length;

  return (
    <div className="shg">
      <div className={'card shb ' + (feedback === 'bad' ? 'shake' : '')}>
        {q.reverse ? <Shadow char={q.target} mirror={c.mirror} show={solved} /> : <Mascot char={q.target} expr={solved ? 'happy' : 'smile'} anim={solved ? 'jump' : 'idle'} size="82%" />}
      </div>
      <div className="sho" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {q.options.map((o, i) => {
          const ok = o === q.target;
          const state = picked === o ? (ok ? 'good' : feedback === 'bad' ? 'bad' : '') : '';
          return (
            <button key={o + round} className={'btn shopt ' + state} onClick={() => pick(o)} data-ok={E2E ? String(ok) : undefined}
              aria-label={(lang === 'vi' ? 'Lựa chọn ' : 'Choice ') + (i + 1)}>
              {q.reverse ? <Mascot char={o} expr="smile" anim={null} size="82%" /> : <Shadow char={o} mirror={c.mirror} show={solved && ok} />}
              <span className="shn">{i + 1}</span>
            </button>
          );
        })}
      </div>
      <style>{`
        .shg { height: 100%; display: grid; grid-template-columns: minmax(0, 38%) minmax(0, 1fr); gap: clamp(10px, 2cqw, 24px); padding-bottom: 3cqh; }
        .shb { border-width: 5px; border-radius: 36px; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 60%, #FEF9C3, #fff 70%); min-height: 0; }
        .sho { display: grid; gap: clamp(8px, 1.6cqw, 18px); min-height: 0; grid-auto-rows: minmax(0, 1fr); }
        .shopt { position: relative; height: auto; min-height: 0; border-radius: 28px; background: #FFF7ED; display: flex; align-items: center; justify-content: center; padding: 6px; }
        .shopt.good { background: #BBF7D0; }
        .shopt.bad { background: #FECACA; }
        .shn { position: absolute; bottom: 6px; left: 50%; transform: translateX(-50%); width: clamp(26px, 5cqh, 38px); height: clamp(26px, 5cqh, 38px); border-radius: 50%; background: var(--sun); border: 3px solid var(--ink); font-weight: 800; font-size: clamp(15px, 3cqh, 22px); display: flex; align-items: center; justify-content: center; }
      `}</style>
    </div>
  );
}
