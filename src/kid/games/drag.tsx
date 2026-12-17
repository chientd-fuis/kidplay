'use client';
import { useEffect, useRef, useState } from 'react';
import { localXY } from '@/lib/client/kid';

// Drag and drop inside one game area. All numbers are in the area's own pixels, so it also works when a phone
// held upright shows the game turned sideways (the .kid box is rotated with CSS).
export interface Drag<T> { item: T; x: number; y: number; fx: number; fy: number; moved: boolean }
type Box = { x: number; y: number; w: number; h: number };

export function useDrag<T>(area: React.RefObject<HTMLDivElement | null>, onDrop: (d: Drag<T>) => void) {
  const [drag, setDrag] = useState<Drag<T> | null>(null);
  const cur = useRef<Drag<T> | null>(null);
  const start0 = useRef([0, 0]);
  const drop = useRef(onDrop);
  drop.current = onDrop;

  // box: where the piece is drawn now, so it stays under the finger at the same spot while it moves.
  const start = (item: T, e: React.PointerEvent, box: Box) => {
    if (!area.current || cur.current) return;
    e.preventDefault();
    const [x, y] = localXY(e, area.current);
    start0.current = [x, y];
    cur.current = { item, x, y, fx: (x - box.x) / box.w, fy: (y - box.y) / box.h, moved: false };
    setDrag(cur.current);
  };

  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      if (!area.current || !cur.current) return;
      const [x, y] = localXY(e, area.current);
      const moved = cur.current.moved || Math.hypot(x - start0.current[0], y - start0.current[1]) > 6;
      cur.current = { ...cur.current, x, y, moved };
      setDrag(cur.current);
    };
    const up = (e: PointerEvent) => {
      move(e);
      const d = cur.current;
      cur.current = null;
      setDrag(null);
      if (d) drop.current(d);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [!!drag]); // eslint-disable-line react-hooks/exhaustive-deps

  return { drag, start };
}

// The element's layout size (not changed by the sideways rotation).
export function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [s, setS] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setS({ w: el.offsetWidth, h: el.offsetHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return s;
}

// Best grid for n equal squares in a w × h box.
export function fitGrid(n: number, w: number, h: number) {
  let best = { cols: 1, rows: n, cell: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cell = Math.min(w / cols, h / rows);
    if (cell > best.cell) best = { cols, rows, cell };
  }
  return best;
}
