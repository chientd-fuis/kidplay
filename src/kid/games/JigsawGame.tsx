'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Mascot from '@/components/Mascot';
import { charUrl, E2E, pick, sfx, shuffle } from '@/lib/client/kid';
import type { GameProps } from '../types';
import { fitGrid, useDrag, useSize } from './drag';

export const JIGSAW_POOL = ['animals/lion', 'animals/panda', 'animals/fox', 'animals/bunny', 'animals/frog', 'animals/bear', 'animals/cat', 'animals/dog', 'animals/pig', 'animals/chick'];
const EXTRAS = ['fruits/apple', 'fruits/banana', 'fruits/strawberry', 'fruits/watermelon', 'fruits/pineapple', 'fruits/grape', 'objects/ball', 'objects/umbrella', 'objects/book', 'objects/backpack'];
const SKIES = [['#BAE6FD', '#86EFAC'], ['#FBCFE8', '#FDE68A'], ['#C7D2FE', '#A7F3D0'], ['#FED7AA', '#BEF264'], ['#DDD6FE', '#FECDD3'], ['#A5F3FC', '#FDE047']];

interface SceneDef { main: string; sky: string; ground: string; a: string; b: string }

// The picture: sky, ground, sun, a big friend in the middle and two small things in the corners.
// Every size is a share of the picture, so a piece can draw its part of it at any size.
function Scene({ s, w, h }: { s: SceneDef; w: number; h: number }) {
  const m = Math.min(w, h);
  const img = (src: string, x: number, y: number, size: number) => (
    <img src={src} alt="" draggable={false} style={{ position: 'absolute', left: x, top: y, width: size, height: size, pointerEvents: 'none' }} />
  );
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, background: `linear-gradient(${s.sky} 0 64%, ${s.ground} 64% 100%)` }}>
      <div style={{ position: 'absolute', left: w * 0.06, top: h * 0.07, width: m * 0.18, height: m * 0.18, borderRadius: '50%', background: '#FDE047', boxShadow: `0 0 0 ${m * 0.03}px #FEF08A` }} />
      <div style={{ position: 'absolute', right: w * 0.08, top: h * 0.1, width: m * 0.26, height: m * 0.09, borderRadius: 999, background: '#fff', opacity: 0.9 }} />
      {img(charUrl(s.main, 'happy'), (w - m * 0.62) / 2, h * 0.1, m * 0.62)}
      {img(charUrl(s.a, 'smile'), w * 0.03, h - m * 0.3, m * 0.27)}
      {img(charUrl(s.b, 'wink'), w - m * 0.3, h - m * 0.3, m * 0.27)}
    </div>
  );
}

function Piece({ s, i, cols, rows, size, x, y, style, ...rest }: { s: SceneDef; i: number; cols: number; rows: number; size: number; x: number; y: number; style?: React.CSSProperties } & React.HTMLAttributes<HTMLDivElement>) {
  const col = i % cols, row = Math.floor(i / cols);
  return (
    <div {...rest} style={{ position: 'absolute', left: x, top: y, width: size, height: size, overflow: 'hidden', touchAction: 'none', ...style }}>
      <div style={{ position: 'absolute', left: -col * size, top: -row * size }}><Scene s={s} w={cols * size} h={rows * size} /></div>
    </div>
  );
}

// Ghép tranh: drag the pieces onto the board. More pieces every level.
export default function JigsawGame({ game, lang, onDone, onProgress, setPrompt, say }: GameProps) {
  const c = game.config;
  const cols = Math.max(2, Math.min(6, c.cols || 2)), rows = Math.max(2, Math.min(5, c.rows || 2)), n = cols * rows;
  const pics = Math.max(1, Math.min(4, c.pictures || 2));
  const scenes: SceneDef[] = useMemo(() => {
    const pool: string[] = c.pool?.length ? c.pool : JIGSAW_POOL;
    return shuffle(pool).slice(0, pics).map((main) => {
      const [sky, ground] = pick(SKIES);
      const [a, b] = shuffle(EXTRAS);
      return { main, sky, ground, a, b };
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [pi, setPi] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [complete, setComplete] = useState(false);
  const misses = useRef(0);
  const trayOrder = useMemo(() => shuffle([...Array(n).keys()]), [pi, n]);
  const area = useRef<HTMLDivElement>(null);
  const { w: W, h: H } = useSize(area);
  const scene = scenes[pi];

  useEffect(() => {
    setPrompt(lang === 'vi' ? `Ghép tranh ${pi + 1}/${pics}` : `Puzzle ${pi + 1}/${pics}`, lang === 'vi' ? 'Kéo các mảnh ghép vào đúng chỗ nhé' : 'Drag the pieces into place');
    onProgress(pi * n, pics * n);
  }, [pi]); // eslint-disable-line react-hooks/exhaustive-deps

  // layout: board on the left, pieces waiting on the right
  const gap = Math.max(12, W * 0.025);
  const p = Math.max(10, Math.floor(Math.min((W * 0.58 - gap) / cols, (H - 16) / rows)));
  const bx = 8, by = Math.round((H - rows * p) / 2);
  const tx = bx + cols * p + gap, tw = Math.max(40, W - tx - 4);
  const g = fitGrid(n, tw, H - 8);
  const ts = Math.floor(Math.min(g.cell * 0.86, p)); // never bigger than its place on the board
  const ty = (H - g.rows * g.cell) / 2;
  const traySpot = (k: number) => ({ x: tx + (k % g.cols) * g.cell + (g.cell - ts) / 2, y: ty + Math.floor(k / g.cols) * g.cell + (g.cell - ts) / 2 });

  const { drag, start } = useDrag<number>(area, (d) => {
    if (!d.moved) return;
    const i = d.item, col = i % cols, row = Math.floor(i / cols);
    const cx = d.x - d.fx * p + p / 2, cy = d.y - d.fy * p + p / 2;
    const sx = bx + col * p + p / 2, sy = by + row * p + p / 2;
    if (Math.hypot(cx - sx, cy - sy) < p * 0.45) {
      sfx.good();
      const now = [...placed, i];
      setPlaced(now);
      onProgress(pi * n + now.length, pics * n);
      if (now.length === n) {
        setComplete(true);
        say(lang === 'vi' ? 'Hoàn thành bức tranh rồi! Giỏi quá!' : 'You finished the picture!');
        setTimeout(() => {
          if (pi + 1 < pics) { setPi(pi + 1); setPlaced([]); setComplete(false); }
          else {
            const m = misses.current, stars = m <= 1 ? 3 : m <= Math.ceil(n * pics * 0.4) ? 2 : 1;
            onDone({ stars, correct: n * pics, total: n * pics + m });
          }
        }, 1800);
      }
    } else if (cx > bx && cx < bx + cols * p && cy > by && cy < by + rows * p) {
      misses.current++;
      sfx.bad();
      setWrong(i);
      setTimeout(() => setWrong(null), 600);
    }
  });

  return (
    <div ref={area} style={{ position: 'relative', height: '100%', touchAction: 'none', userSelect: 'none' }}>
      {W > 0 && (
        <>
          <div style={{ position: 'absolute', left: bx - 6, top: by - 6, width: cols * p + 12, height: rows * p + 12, border: '5px solid var(--ink)', borderRadius: 20, background: '#fff', overflow: 'hidden' }}>
            {c.hint && <div style={{ position: 'absolute', left: 1, top: 1, opacity: 0.25, filter: 'grayscale(.4)' }}><Scene s={scene} w={cols * p} h={rows * p} /></div>}
          </div>
          {[...Array(n).keys()].map((i) => {
            const x = bx + (i % cols) * p, y = by + Math.floor(i / cols) * p;
            return placed.includes(i)
              ? <Piece key={'b' + pi + '-' + i} s={scene} i={i} cols={cols} rows={rows} size={p} x={x} y={y} className="pop" style={{ boxShadow: complete ? 'none' : 'inset 0 0 0 1px #ffffff99' }} />
              : <div key={'e' + i} style={{ position: 'absolute', left: x + 2, top: y + 2, width: p - 4, height: p - 4, border: '3px dashed #CBD5E1', borderRadius: 10 }} />;
          })}
          {complete && (
            <div style={{ position: 'absolute', left: bx + (cols * p) / 2 - p * 0.6, top: by - p * 0.15, width: p * 1.2 }} className="pop">
              <Mascot char="heroes/star-kid" expr="happy" anim="cheer" size={Math.min(p * 1.2, H * 0.4)} />
            </div>
          )}
          {trayOrder.map((i, k) => {
            if (placed.includes(i) || drag?.item === i) return null;
            const s = traySpot(k);
            return (
              <Piece key={'t' + pi + '-' + i} s={scene} i={i} cols={cols} rows={rows} size={ts} x={s.x} y={s.y} data-i={E2E ? i : undefined}
                className={wrong === i ? 'shake' : ''}
                onPointerDown={(e) => start(i, e, { x: s.x, y: s.y, w: ts, h: ts })}
                style={{ borderRadius: Math.max(6, ts * 0.1), border: '3px solid var(--ink)', boxShadow: '0 5px 0 rgba(0,0,0,.25)', cursor: 'grab' }} />
            );
          })}
          {drag && (
            <Piece s={scene} i={drag.item} cols={cols} rows={rows} size={p} x={drag.x - drag.fx * p} y={drag.y - drag.fy * p}
              style={{ borderRadius: Math.max(6, p * 0.08), border: '3px solid var(--ink)', boxShadow: '0 12px 18px rgba(0,0,0,.3)', transform: 'scale(1.04)', zIndex: 5, pointerEvents: 'none' }} />
          )}
        </>
      )}
    </div>
  );
}
