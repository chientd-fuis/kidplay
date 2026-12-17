'use client';
import { useEffect, useRef, useState } from 'react';
import Mascot from '@/components/Mascot';
import { E2E, pick, sfx, shuffle } from '@/lib/client/kid';
import type { GameProps } from '../types';
import { fitGrid, useDrag, useSize } from './drag';
import { SHADOW_POOL, Shadow } from './ShadowGame';

const rad = (d: number) => (d * Math.PI) / 180;
const poly = (n: number, r = 46, rot = -90) => Array.from({ length: n }, (_, i) => `${50 + r * Math.cos(rad(rot + (360 * i) / n))},${50 + r * Math.sin(rad(rot + (360 * i) / n))}`).join(' ');
const starPts = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 20 : 48; return `${50 + r * Math.cos(rad(-90 + 36 * i))},${54 + r * Math.sin(rad(-90 + 36 * i))}`; }).join(' ');

type P = React.SVGProps<SVGElement>;
// Shapes in a 100 × 100 box. Names are read aloud when a piece is picked up.
export const SHAPES: Record<string, { vi: string; en: string; draw: (p: P) => React.ReactNode }> = {
  circle: { vi: 'hình tròn', en: 'circle', draw: (p) => <circle cx={50} cy={50} r={46} {...(p as any)} /> },
  square: { vi: 'hình vuông', en: 'square', draw: (p) => <rect x={7} y={7} width={86} height={86} rx={6} {...(p as any)} /> },
  triangle: { vi: 'hình tam giác', en: 'triangle', draw: (p) => <polygon points="50,6 95,90 5,90" {...(p as any)} /> },
  rect: { vi: 'hình chữ nhật', en: 'rectangle', draw: (p) => <rect x={4} y={24} width={92} height={52} rx={5} {...(p as any)} /> },
  star: { vi: 'ngôi sao', en: 'star', draw: (p) => <polygon points={starPts} {...(p as any)} /> },
  heart: { vi: 'trái tim', en: 'heart', draw: (p) => <path d="M50 90 C22 68 5 52 5 31 C5 15 17 6 30 6 C40 6 47 12 50 20 C53 12 60 6 70 6 C83 6 95 15 95 31 C95 52 78 68 50 90 Z" {...(p as any)} /> },
  diamond: { vi: 'hình thoi', en: 'diamond', draw: (p) => <polygon points="50,4 88,50 50,96 12,50" {...(p as any)} /> },
  oval: { vi: 'hình bầu dục', en: 'oval', draw: (p) => <ellipse cx={50} cy={50} rx={46} ry={30} {...(p as any)} /> },
  half: { vi: 'nửa hình tròn', en: 'half circle', draw: (p) => <path d="M4 72 A46 46 0 0 1 96 72 Z" {...(p as any)} /> },
  hexagon: { vi: 'hình lục giác', en: 'hexagon', draw: (p) => <polygon points={poly(6, 46, 0)} {...(p as any)} /> },
  pentagon: { vi: 'hình ngũ giác', en: 'pentagon', draw: (p) => <polygon points={poly(5, 47)} {...(p as any)} /> },
  moon: { vi: 'mặt trăng', en: 'moon', draw: (p) => <path d="M64 6 A45 45 0 1 0 94 74 A36 36 0 1 1 64 6 Z" {...(p as any)} /> },
  cross: { vi: 'chữ thập', en: 'cross', draw: (p) => <polygon points="36,6 64,6 64,36 94,36 94,64 64,64 64,94 36,94 36,64 6,64 6,36 36,36" {...(p as any)} /> },
  arrow: { vi: 'mũi tên', en: 'arrow', draw: (p) => <polygon points="4,36 54,36 54,10 96,50 54,90 54,64 4,64" {...(p as any)} /> },
  trapezoid: { vi: 'hình thang', en: 'trapezoid', draw: (p) => <polygon points="26,20 74,20 96,82 4,82" {...(p as any)} /> },
};
export const BASIC_SHAPES = ['circle', 'square', 'triangle', 'rect', 'star', 'heart'];
const COLORS = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7', '#EC4899', '#14B8A6', '#F97316'];

interface Hole { id: number; key: string; big: boolean; angle: number }
interface Piece { id: number; key: string; big: boolean; angle: number; color: string }

function ShapeView({ k, size, angle = 0, color, hole, outline }: { k: string; size: number; angle?: number; color?: string; hole?: boolean; outline?: boolean }) {
  if (k.startsWith('char:')) {
    const ch = k.slice(5);
    return hole ? <Shadow char={ch} size={size + 'px'} /> : <Mascot char={ch} expr="happy" anim={null} size={size} />;
  }
  const look = hole
    ? { fill: outline ? 'none' : '#334155', fillOpacity: 0.55, stroke: '#1E293B', strokeWidth: 4, strokeDasharray: '9 6' }
    : { fill: color, stroke: '#3B2A20', strokeWidth: 5 };
  return (
    <svg viewBox="-4 -4 108 108" width={size} height={size} style={{ display: 'block', overflow: 'visible', transform: `rotate(${angle}deg)`, transition: 'transform .3s' }}>
      {SHAPES[k]?.draw({ ...look, strokeLinejoin: 'round' } as any)}
    </svg>
  );
}

// Xếp hình: drag each shape into its hole. When all three fit, three new holes appear.
// Later levels: more shapes, turned pieces, look-alike decoys, big and small of the same shape, friend-shaped holes.
export default function ShapesGame({ game, lang, onDone, onProgress, setPrompt, say }: GameProps) {
  const c = game.config;
  const waves = Math.max(1, Math.min(8, c.waves || 3));
  const per = 3;
  const shapes: string[] = (c.shapes?.length ? c.shapes : BASIC_SHAPES).filter((k: string) => SHAPES[k]);
  const nextId = useRef(1);
  const [wave, setWave] = useState(0);
  const [set, setSet] = useState(() => makeWave());
  const [filled, setFilled] = useState<Record<number, Piece>>({});
  const [wrong, setWrong] = useState<number | null>(null);
  const misses = useRef(0);
  const area = useRef<HTMLDivElement>(null);
  const { w: W, h: H } = useSize(area);

  function makeWave() {
    const id = () => nextId.current++;
    const keys = shuffle(shapes).slice(0, per);
    const holes: Hole[] = keys.map((key) => ({ id: id(), key, big: true, angle: c.rotate && key !== 'circle' ? pick([0, 30, 90, 135, 180, 270]) : 0 }));
    if (c.sizes && Math.random() < 0.6) { holes[1] = { ...holes[0], id: id(), big: false }; } // a big and a small of the same shape
    if (c.chars && Math.random() < 0.7) holes[per - 1] = { id: id(), key: 'char:' + pick(SHADOW_POOL), big: true, angle: 0 };
    const colors = shuffle(COLORS);
    const pieces: Piece[] = holes.map((h, i) => ({ id: id(), key: h.key, big: h.big, angle: c.rotate && h.angle ? h.angle + pick([90, 180, -90]) : 0, color: colors[i] }));
    const spare = shuffle(Object.keys(SHAPES).filter((k) => !holes.some((h) => h.key === k)));
    for (let i = 0; i < (c.decoys || 0); i++) pieces.push({ id: id(), key: spare[i], big: true, angle: c.rotate ? pick([0, 90, 180]) : 0, color: colors[per + i] });
    return { holes: shuffle(holes), pieces: shuffle(pieces) };
  }

  useEffect(() => {
    setPrompt(lang === 'vi' ? `Xếp hình: lượt ${wave + 1}/${waves}` : `Shapes: round ${wave + 1}/${waves}`, lang === 'vi' ? 'Kéo mỗi hình vào đúng chỗ của nó nhé' : 'Drag each shape into its place');
    onProgress(wave * per, waves * per);
  }, [wave]); // eslint-disable-line react-hooks/exhaustive-deps

  // layout: holes on a board (left), pieces waiting on the right
  const BW = W * 0.6, gap = Math.max(12, W * 0.025);
  const s = Math.max(30, Math.min(BW / 3.5, H * 0.42));
  const sizeOf = (big: boolean) => (big ? s : Math.round(s * 0.62));
  const holeAt = (i: number) => ({ x: 8 + (BW * (i + 0.5)) / per, y: H / 2 + (c.jitter ? (i % 2 ? -1 : 1) * H * 0.16 : 0) });
  const waiting = set.pieces.filter((p) => !Object.values(filled).some((f) => f.id === p.id));
  const tx = 8 + BW + gap, tw = Math.max(40, W - tx - 4);
  const g = fitGrid(set.pieces.length, tw, H - 8);
  const scale = Math.min(1, (g.cell * 0.86) / s);
  const ty = (H - g.rows * g.cell) / 2;
  const spot = (k: number) => ({ x: tx + (k % g.cols) * g.cell + g.cell / 2, y: ty + Math.floor(k / g.cols) * g.cell + g.cell / 2 });

  const { drag, start } = useDrag<Piece>(area, (d) => {
    if (!d.moved) return;
    const p = d.item, ds = sizeOf(p.big);
    const cx = d.x - d.fx * ds + ds / 2, cy = d.y - d.fy * ds + ds / 2;
    const near = set.holes.map((h, i) => ({ h, i, dist: Math.hypot(cx - holeAt(i).x, cy - holeAt(i).y) })).filter((o) => !filled[o.h.id] && o.dist < s * 0.55).sort((a, b) => a.dist - b.dist)[0];
    if (!near) return;
    if (near.h.key === p.key && near.h.big === p.big) {
      sfx.good();
      const f = { ...filled, [near.h.id]: p };
      setFilled(f);
      const n = Object.keys(f).length;
      onProgress(wave * per + n, waves * per);
      if (n === set.holes.length) {
        say(lang === 'vi' ? pick(['Giỏi quá!', 'Đúng hết rồi!', 'Tuyệt vời!']) : 'Great!');
        setTimeout(() => {
          if (wave + 1 < waves) { setSet(makeWave()); setFilled({}); setWave(wave + 1); }
          else {
            const m = misses.current, total = waves * per, stars = m <= 1 ? 3 : m <= Math.ceil(total * 0.4) ? 2 : 1;
            onDone({ stars, correct: total, total: total + m });
          }
        }, 1000);
      }
    } else {
      misses.current++;
      sfx.bad();
      setWrong(p.id);
      say(lang === 'vi' ? 'Chưa vừa, thử chỗ khác nhé' : 'It does not fit, try another place');
      setTimeout(() => setWrong(null), 600);
    }
  });

  const nameOf = (k: string) => (k.startsWith('char:') ? '' : SHAPES[k]?.[lang] || '');

  return (
    <div ref={area} style={{ position: 'relative', height: '100%', touchAction: 'none', userSelect: 'none' }}>
      {W > 0 && (
        <>
          <div style={{ position: 'absolute', left: 4, top: 4, width: BW + 8, height: H - 8, border: '5px solid var(--ink)', borderRadius: 32, background: '#FDE68A', boxShadow: 'inset 0 -10px 0 #F59E0B55' }} />
          {set.holes.map((h, i) => {
            const at = holeAt(i), sz = sizeOf(h.big), f = filled[h.id];
            return (
              <div key={h.id} data-hole={E2E ? h.key + (h.big ? '' : '-small') : undefined} style={{ position: 'absolute', left: at.x - sz / 2, top: at.y - sz / 2, width: sz, height: sz }}>
                {f ? <div className="pop"><ShapeView k={f.key} size={sz} angle={h.angle} color={f.color} /></div> : <ShapeView k={h.key} size={sz} angle={h.angle} hole outline={c.outline} />}
              </div>
            );
          })}
          {set.pieces.map((p, k) => {
            if (!waiting.includes(p) || drag?.item.id === p.id) return null;
            const at = spot(k), sz = sizeOf(p.big) * scale;
            return (
              <div key={p.id} className={wrong === p.id ? 'shake' : ''} data-piece={E2E ? p.key + (p.big ? '' : '-small') : undefined}
                onPointerDown={(e) => { say(nameOf(p.key)); start(p, e, { x: at.x - sz / 2, y: at.y - sz / 2, w: sz, h: sz }); }}
                style={{ position: 'absolute', left: at.x - sz / 2, top: at.y - sz / 2, width: sz, height: sz, cursor: 'grab', touchAction: 'none', filter: 'drop-shadow(0 5px 0 rgba(0,0,0,.25))' }}>
                <ShapeView k={p.key} size={sz} angle={p.angle} color={p.color} />
              </div>
            );
          })}
          {drag && (() => {
            const sz = sizeOf(drag.item.big);
            return (
              <div style={{ position: 'absolute', left: drag.x - drag.fx * sz, top: drag.y - drag.fy * sz, width: sz, height: sz, zIndex: 5, pointerEvents: 'none', filter: 'drop-shadow(0 12px 8px rgba(0,0,0,.3))' }}>
                <ShapeView k={drag.item.key} size={sz} angle={drag.item.angle} color={drag.item.color} />
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
