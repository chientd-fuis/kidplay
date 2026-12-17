'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Mascot from '@/components/Mascot';
import { E2E, sfx, shuffle, tr } from '@/lib/client/kid';
import type { GameProps } from '../types';

// Flip two cards, find the matching pairs.
export default function MemoryGame({ game, lang, onDone, onProgress, setPrompt }: GameProps) {
  const basePool: string[] = [...new Set<string>([...(game.config.pool || []), 'animals/cat', 'animals/dog', 'animals/bunny', 'animals/bear'])];
  const pairs = Math.max(2, Math.min(10, game.config.pairs || 3, basePool.length));
  const cards = useMemo(() => {
    const pool: string[] = shuffle([...(game.config.pool?.length >= pairs ? game.config.pool : basePool)]);
    const chosen = pool.slice(0, pairs);
    return shuffle([...chosen, ...chosen].map((c, i) => ({ id: i, c })));
  }, [game.config.pool, pairs]);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Set<string>>(new Set());
  const moves = useRef(0);
  const busy = useRef(false);

  useEffect(() => { setPrompt(tr('findPairs', lang)); onProgress(0, pairs); }, [setPrompt, lang, onProgress, pairs]);

  function flip(i: number) {
    if (busy.current || open.includes(i) || found.has(cards[i].c)) return;
    sfx.tap();
    const now = [...open, i];
    setOpen(now);
    if (now.length < 2) return;
    moves.current++;
    busy.current = true;
    const [a, b] = now;
    if (cards[a].c === cards[b].c) {
      setTimeout(() => {
        sfx.good();
        const f = new Set(found).add(cards[a].c);
        setFound(f); setOpen([]); busy.current = false;
        onProgress(f.size, pairs);
        if (f.size === pairs) {
          const stars = moves.current <= pairs + 2 ? 3 : moves.current <= pairs * 2 ? 2 : 1;
          setTimeout(() => onDone({ stars, correct: pairs, total: moves.current }), 700);
        }
      }, 400);
    } else {
      setTimeout(() => { setOpen([]); busy.current = false; }, 900);
    }
  }

  const cols = cards.length <= 6 ? 3 : cards.length <= 8 ? 4 : cards.length <= 12 ? 4 : cards.length <= 16 ? 4 : 5;
  const rows = Math.ceil(cards.length / cols);
  return (
    <div style={{ height: '100%', display: 'flex', justifyContent: 'center', paddingBottom: '3cqh' }}>
      <div style={{ height: '100%', aspectRatio: `${cols * 1.15} / ${rows}`, maxWidth: '100%', display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`, gap: 'clamp(6px, 1.5cqh, 14px)' }}>
        {cards.map((card, i) => {
          const up = open.includes(i) || found.has(card.c);
          return (
            <button key={card.id} data-c={E2E ? card.c : undefined} onClick={() => flip(i)} aria-label={up ? card.c : 'Thẻ ' + (i + 1)}
              style={{ border: '4px solid var(--ink)', borderRadius: 22, boxShadow: '0 5px 0 var(--ink)', background: found.has(card.c) ? '#BBF7D0' : up ? '#fff' : 'var(--blue)', padding: 4,
                display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform .25s', transform: up ? 'rotateY(0)' : 'rotateY(180deg)' }}>
              {up ? <Mascot char={card.c} expr={found.has(card.c) ? 'happy' : 'smile'} anim={found.has(card.c) ? 'cheer' : null} size="90%" /> : <span style={{ fontSize: 'clamp(30px, 6cqh, 50px)', fontWeight: 800, color: '#fff', transform: 'rotateY(180deg)' }}>?</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
