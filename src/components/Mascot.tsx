'use client';
import { useEffect, useRef, useState } from 'react';
import { Animator2D } from '@/lib/kp/kidplay-anim.js';
import { charUrl, getSvg, loadSvg, Expr } from '@/lib/client/kid';

type Props = { char: string; expr?: Expr; anim?: string | null; size?: number | string; className?: string; style?: React.CSSProperties; label?: string };

// A character from the pack, drawn inline so it can move (walk, jump, cheer...).
export default function Mascot({ char, expr = 'smile', anim = 'idle', size = 160, className, style, label }: Props) {
  const url = charUrl(char, expr);
  const [svg, setSvg] = useState(() => getSvg(url) || '');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    const cached = getSvg(url);
    if (cached) setSvg(cached); else loadSvg(url).then((t) => live && setSvg(t));
    return () => { live = false; };
  }, [url]);

  useEffect(() => {
    const el = ref.current?.querySelector('svg');
    if (!el || !anim) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = new Animator2D(anim);
    a.t0 -= Math.random() * 800; // characters side by side don't move in lockstep
    a.add(el);
    return () => a.clear();
  }, [svg, anim]);

  return (
    <div
      ref={ref}
      className={'mascot ' + (className || '')}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size, flex: 'none', ...style }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
