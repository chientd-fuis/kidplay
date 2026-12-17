'use client';
import { useEffect, useRef, useState } from 'react';
import Mascot from '@/components/Mascot';
import Icon from '@/components/Icon';
import { sfx, starsFor, tr } from '@/lib/client/kid';
import type { GameProps } from '../types';

const FONT = "800 {S}px 'Baloo 2', sans-serif";

// Trace the dotted letter or digit with a finger or Apple Pencil. The stroke is scored against
// the letter's own shape: most ink must sit on the letter, and most of the letter must be covered.
export default function TraceGame({ game, lang, mascot, onDone, onProgress, setPrompt }: GameProps) {
  const chars: string[] = (game.config.chars?.length ? game.config.chars : ['A']).slice(0, game.config.rounds || 10);
  const total = chars.length;
  const [i, setI] = useState(0);
  const [state, setState] = useState<'draw' | 'good' | 'bad'>('draw');
  const [tick, setTick] = useState(0); // bump to wipe the canvas and start the letter again
  const canvas = useRef<HTMLCanvasElement>(null);
  const mask = useRef<{ inside: Uint8Array; core: Uint8Array; w: number; h: number } | null>(null);
  const drawing = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const ink = useRef<Uint8Array>(new Uint8Array(0));
  const correct = useRef(0);
  const missed = useRef(false);
  const ch = chars[i];

  useEffect(() => { setPrompt(tr('trace', lang)); onProgress(0, total); }, [setPrompt, lang, onProgress, total]);

  // Draw the guide and build the scoring masks whenever the letter or the size changes.
  useEffect(() => {
    const cv = canvas.current!;
    const setup = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth, h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      const c = cv.getContext('2d')!;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = Math.min(h * 0.78, (w * 0.9) / Math.max(1, ch.length * 0.62));
      const font = FONT.replace('{S}', String(Math.round(size)));
      const paint = (ctx: CanvasRenderingContext2D, mode: 'guide' | 'core' | 'inside') => {
        ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const y = h / 2 + size * 0.06;
        if (mode === 'guide') {
          ctx.clearRect(0, 0, w, h);
          // writing lines like a Vietnamese school notebook
          ctx.strokeStyle = '#BFDBFE'; ctx.lineWidth = 2;
          for (let k = 0; k <= 4; k++) { const yy = h / 2 - size * 0.4 + (k * size * 0.8) / 4; ctx.beginPath(); ctx.moveTo(10, yy); ctx.lineTo(w - 10, yy); ctx.stroke(); }
          ctx.fillStyle = '#F3F4F6'; ctx.fillText(ch, w / 2, y);
          ctx.setLineDash([3, 12]); ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = '#9CA3AF'; ctx.strokeText(ch, w / 2, y); ctx.setLineDash([]);
        } else {
          ctx.fillStyle = '#000'; ctx.fillText(ch, w / 2, y);
          if (mode === 'inside') { ctx.lineWidth = size * 0.09; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(ch, w / 2, y); }
        }
      };
      paint(c, 'guide');
      const grid = (mode: 'core' | 'inside') => {
        const off = document.createElement('canvas'); off.width = Math.ceil(w / 4); off.height = Math.ceil(h / 4);
        const o = off.getContext('2d')!; o.scale(0.25, 0.25); paint(o, mode);
        const d = o.getImageData(0, 0, off.width, off.height).data;
        const out = new Uint8Array(off.width * off.height);
        for (let k = 0; k < out.length; k++) out[k] = d[k * 4 + 3] > 60 ? 1 : 0;
        return out;
      };
      mask.current = { core: grid('core'), inside: grid('inside'), w: Math.ceil(w / 4), h: Math.ceil(h / 4) };
      ink.current = new Uint8Array(mask.current.w * mask.current.h);
    };
    (document.fonts?.ready || Promise.resolve()).then(setup);
    const ro = new ResizeObserver(setup); ro.observe(cv);
    return () => ro.disconnect();
  }, [ch, tick]);

  const pos = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as [number, number]; };
  const mark = (x: number, y: number) => {
    const m = mask.current; if (!m) return;
    const gx = Math.floor(x / 4), gy = Math.floor(y / 4);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const X = gx + dx, Y = gy + dy;
      if (X >= 0 && Y >= 0 && X < m.w && Y < m.h) ink.current[Y * m.w + X] = 1;
    }
  };
  const line = (a: [number, number], b: [number, number], pressure = 0.5) => {
    const c = canvas.current!.getContext('2d')!;
    c.strokeStyle = '#EF4444'; c.lineWidth = 14 + pressure * 14; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
    const steps = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
    for (let k = 0; k <= steps; k++) mark(a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps);
  };
  const down = (e: React.PointerEvent) => { if (state !== 'draw') return; (e.target as Element).setPointerCapture(e.pointerId); drawing.current = true; last.current = pos(e); line(last.current, last.current, e.pressure); };
  const move = (e: React.PointerEvent) => { if (!drawing.current) return; const p = pos(e); line(last.current!, p, e.pressure || 0.5); last.current = p; };
  const up = () => { drawing.current = false; };

  function check() {
    const m = mask.current; if (!m) return;
    let inkN = 0, inkIn = 0, coreN = 0, coreHit = 0;
    for (let k = 0; k < ink.current.length; k++) {
      if (ink.current[k]) { inkN++; if (m.inside[k]) inkIn++; }
      if (m.core[k]) { coreN++; if (ink.current[k]) coreHit++; }
    }
    const ok = inkN > 10 && inkIn / inkN >= 0.7 && coreHit / Math.max(1, coreN) >= 0.5;
    if (ok) {
      sfx.good(); setState('good');
      if (!missed.current) correct.current++;
      setTimeout(() => {
        missed.current = false; setState('draw');
        const next = i + 1; onProgress(next, total);
        if (next >= total) onDone({ correct: correct.current, total, stars: starsFor(correct.current, total) });
        else setI(next);
      }, 1200);
    } else {
      sfx.bad(); missed.current = true; setState('bad');
      setTimeout(() => { ink.current.fill(0); setState('draw'); setTick((t) => t + 1); }, 900);
    }
  }

  return (
    <div style={{ height: '100%', display: 'grid', gridTemplateColumns: 'minmax(120px, 18%) minmax(0, 1fr) minmax(120px, 16%)', gap: 18, paddingBottom: '4vh' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end' }}>
        {state !== 'draw' && <div className="card pop" style={{ padding: '6px 14px', fontSize: 22, fontWeight: 800, color: state === 'good' ? 'var(--green)' : '#B91C1C' }}>{state === 'good' ? tr('right', lang) : tr('tryAgain', lang)}</div>}
        <Mascot char={mascot} expr={state === 'good' ? 'happy' : state === 'bad' ? 'wow' : 'smile'} anim={state === 'good' ? 'cheer' : 'idle'} size="min(190px, 28vh)" />
      </div>
      <div className={'card ' + (state === 'bad' ? 'shake' : '')} style={{ position: 'relative', overflow: 'hidden', background: '#fff' }}>
        <canvas key={ch + tick} ref={canvas} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: 'crosshair' }} aria-label={ch} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, justifyContent: 'center' }}>
        <button className="btn" onClick={() => { ink.current.fill(0); setTick((t) => t + 1); }}><Icon name="trash" /> {tr('clear', lang)}</button>
        <button className="btn go" onClick={check} disabled={state !== 'draw'}><Icon name="check" color="#fff" /> {tr('done', lang)}</button>
      </div>
    </div>
  );
}
