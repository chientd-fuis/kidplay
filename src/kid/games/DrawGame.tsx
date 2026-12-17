'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Mascot from '@/components/Mascot';
import Icon from '@/components/Icon';
import { E2E, sfx, tr } from '@/lib/client/kid';
import type { GameProps } from '../types';

const PALETTE = ['#3B2A20', '#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7', '#EC4899'];

// Dot-to-dot shapes in a 0..100 box.
const SHAPES: Record<string, [number, number][]> = {
  star: [[50, 5], [61, 38], [96, 38], [68, 59], [79, 93], [50, 72], [21, 93], [32, 59], [4, 38], [39, 38]],
  heart: [[50, 30], [62, 12], [82, 10], [95, 28], [90, 50], [70, 72], [50, 92], [30, 72], [10, 50], [5, 28], [18, 10], [38, 12]],
  house: [[15, 45], [50, 10], [85, 45], [85, 92], [60, 92], [60, 65], [40, 65], [40, 92], [15, 92]],
  fish: [[8, 50], [30, 25], [60, 22], [80, 40], [95, 22], [95, 78], [80, 60], [60, 78], [30, 75]],
};

// Free drawing, mirror drawing and dot-to-dot. Pictures can be saved to the child's gallery.
export default function DrawGame({ game, lang, mascot, onDone, onProgress, setPrompt }: GameProps) {
  const mode: 'free' | 'symmetry' | 'dots' = game.config.mode || 'free';
  const cv = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState(PALETTE[1]);
  const [size, setSize] = useState(12);
  const [saved, setSaved] = useState(false);
  const shapes: string[] = (game.config.shapes || Object.keys(SHAPES)).filter((s: string) => SHAPES[s]);
  const [shapeIdx, setShapeIdx] = useState(0);
  const [nextDot, setNextDot] = useState(0);
  const drawing = useRef(false);
  const nextRef = useRef(0);
  const [, setSized] = useState(0);
  const last = useRef<[number, number] | null>(null);
  const pts = useMemo(() => SHAPES[shapes[shapeIdx]] || SHAPES.star, [shapes, shapeIdx]);

  useEffect(() => {
    setPrompt(tr(mode === 'dots' ? 'connectDots' : mode === 'symmetry' ? 'mirror' : 'freeDraw', lang));
    onProgress(0, mode === 'dots' ? shapes.length : 1);
  }, [mode, lang, setPrompt, onProgress, shapes.length]);

  // canvas size follows its box; keeps what was drawn
  useEffect(() => {
    const c = cv.current!;
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const old = document.createElement('canvas'); old.width = c.width; old.height = c.height; old.getContext('2d')!.drawImage(c, 0, 0);
      c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr);
      const x = c.getContext('2d')!; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.clientWidth, c.clientHeight);
      if (old.width) x.drawImage(old, 0, 0, c.clientWidth, c.clientHeight);
      guides();
      setSized((n) => n + 1);
    };
    const ro = new ResizeObserver(fit); ro.observe(c);
    return () => ro.disconnect();
  }, [shapeIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  const box = () => { const c = cv.current!; const w = c.clientWidth, h = c.clientHeight, s = Math.min(w, h) * 0.86; return { x0: (w - s) / 2, y0: (h - s) / 2, s, w, h }; };
  const dotXY = (k: number) => { const b = box(); return [b.x0 + (pts[k][0] / 100) * b.s, b.y0 + (pts[k][1] / 100) * b.s] as [number, number]; };

  function guides() {
    const c = cv.current!, x = c.getContext('2d')!;
    if (mode === 'symmetry') {
      x.save(); x.setLineDash([10, 10]); x.strokeStyle = '#93C5FD'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(c.clientWidth / 2, 0); x.lineTo(c.clientWidth / 2, c.clientHeight); x.stroke(); x.restore();
    }
    if (mode === 'dots') {
      pts.forEach((_, k) => {
        const [px, py] = dotXY(k);
        x.fillStyle = k < nextRef.current ? '#22C55E' : '#3B2A20';
        x.beginPath(); x.arc(px, py, 10, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#3B2A20'; x.font = "800 22px 'Baloo 2', sans-serif"; x.textAlign = 'center';
        x.fillText(String(k + 1), px + (px < box().w / 2 ? -22 : 22), py - 14);
      });
    }
  }

  const pos = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as [number, number]; };
  const stroke = (a: [number, number], b: [number, number], p = 0.5) => {
    const c = cv.current!, x = c.getContext('2d')!;
    x.strokeStyle = color === 'eraser' ? '#fff' : color; x.lineWidth = size * (0.6 + p * 0.8); x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke();
    if (mode === 'symmetry') { const w = c.clientWidth; x.beginPath(); x.moveTo(w - a[0], a[1]); x.lineTo(w - b[0], b[1]); x.stroke(); }
  };

  function tapDot(p: [number, number]) {
    const [dx, dy] = dotXY(nextDot);
    if (Math.hypot(p[0] - dx, p[1] - dy) > 40) return;
    sfx.tap();
    const x = cv.current!.getContext('2d')!;
    if (nextDot > 0) { const [px, py] = dotXY(nextDot - 1); x.strokeStyle = '#3B82F6'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(dx, dy); x.stroke(); }
    const n = nextDot + 1;
    if (n === pts.length) {
      const [px, py] = dotXY(0); x.beginPath(); x.moveTo(dx, dy); x.lineTo(px, py); x.stroke();
      x.fillStyle = 'rgba(250, 204, 21, .55)'; x.beginPath(); pts.forEach((_, k) => { const [qx, qy] = dotXY(k); k ? x.lineTo(qx, qy) : x.moveTo(qx, qy); }); x.closePath(); x.fill();
      sfx.good();
      onProgress(shapeIdx + 1, shapes.length);
      setTimeout(() => {
        if (shapeIdx + 1 >= shapes.length) onDone({ stars: 3, correct: shapes.length, total: shapes.length });
        else { setNextDot(0); setShapeIdx(shapeIdx + 1); const c = cv.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); }
      }, 1200);
    }
    setNextDot(n);
  }
  useEffect(() => { nextRef.current = nextDot; guides(); }, [nextDot]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e: React.PointerEvent) => {
    const p = pos(e);
    if (mode === 'dots') return tapDot(p);
    (e.target as Element).setPointerCapture(e.pointerId); drawing.current = true; last.current = p; stroke(p, p, e.pressure);
  };
  const move = (e: React.PointerEvent) => { if (!drawing.current) return; const p = pos(e); stroke(last.current!, p, e.pressure || 0.5); last.current = p; };
  const up = () => { drawing.current = false; };
  const clear = () => { const c = cv.current!, x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.clientWidth, c.clientHeight); setNextDot(0); guides(); };

  async function save() {
    const c = cv.current!;
    const small = document.createElement('canvas'); small.width = 800; small.height = Math.round((800 * c.height) / c.width);
    small.getContext('2d')!.drawImage(c, 0, 0, small.width, small.height);
    const r = await fetch('/api/kid/artwork', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dataUrl: small.toDataURL('image/jpeg', 0.75) }) }).catch(() => null);
    if (r?.ok) { setSaved(true); sfx.good(); setTimeout(() => setSaved(false), 2000); }
  }

  return (
    <div style={{ height: '100%', display: 'grid', gridTemplateColumns: mode === 'dots' ? 'minmax(120px, 18%) minmax(0, 1fr)' : 'minmax(0, 1fr) minmax(150px, 18%)', gap: 16, paddingBottom: '4vh' }}>
      {mode === 'dots' && <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}><Mascot char={mascot} expr="happy" anim="wave" size="min(190px, 28vh)" /></div>}
      <div className="card" style={{ overflow: 'hidden', position: 'relative' }}>
        <canvas ref={cv} data-dots={E2E && mode === 'dots' && cv.current ? JSON.stringify(pts.map((_, k) => dotXY(k))) : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} aria-label="canvas" />
        {saved && <div className="pill pop" style={{ position: 'absolute', top: 12, left: 12, background: '#BBF7D0' }}>{tr('saved', lang)}</div>}
      </div>
      {mode !== 'dots' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {PALETTE.map((p) => (
              <button key={p} aria-label={p} aria-pressed={color === p} onClick={() => setColor(p)}
                style={{ height: 'clamp(40px, 7vh, 58px)', borderRadius: 16, border: color === p ? '5px solid var(--ink)' : '3px solid var(--ink)', background: p, boxShadow: color === p ? '0 0 0 4px var(--sun)' : 'none' }} />
            ))}
          </div>
          <div className="seg" role="group" aria-label="brush">
            {[6, 12, 24].map((s) => <button key={s} aria-pressed={size === s && color !== 'eraser'} onClick={() => { setSize(s); if (color === 'eraser') setColor(PALETTE[0]); }} style={{ flex: 1 }}><span style={{ display: 'inline-block', width: s, height: s, borderRadius: '50%', background: 'currentColor' }} /></button>)}
          </div>
          <button className="btn small" aria-pressed={color === 'eraser'} onClick={() => setColor('eraser')} style={{ background: color === 'eraser' ? 'var(--sun)' : '#fff' }}>{lang === 'vi' ? 'Tẩy' : 'Eraser'}</button>
          <button className="btn small" onClick={clear}><Icon name="trash" size={22} /> {tr('clear', lang)}</button>
          <button className="btn small blue" onClick={save}>{tr('save', lang)}</button>
          <div className="grow" />
          <button className="btn go" onClick={() => onDone({ stars: 3, correct: 1, total: 1 })}><Icon name="check" color="#fff" /> {tr('done', lang)}</button>
        </div>
      )}
    </div>
  );
}
