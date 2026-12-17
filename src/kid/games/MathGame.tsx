'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Mascot from '@/components/Mascot';
import { pick, rand, shuffle, starsFor, tr } from '@/lib/client/kid';
import { Big, Blank, Options, QuizLayout, useRounds } from './shared';
import type { GameProps } from '../types';

// One template, seven kinds of maths sheet (see the KidPlay design doc):
// equation (3 + 4 = ?), missing (? − 3 = 4 with a picture), compare (>, <, =), sequence (5 _ 3 _ 1),
// bond (two dice → total), picture (pictures + pictures), symbol (each picture is a number).
type Part = { t: 'n'; v: number } | { t: 'op'; v: string } | { t: 'blank' } | { t: 'icon'; c: string } | { t: 'group'; c: string; n: number } | { t: 'dice'; n: number };
type Q = { parts: Part[]; answer: string; options: string[]; key?: { c: string; v: number }[]; prompt: string };

const OPS: Record<string, (a: number, b: number) => number> = { '+': (a, b) => a + b, '-': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };

function carries(a: number, b: number, op: string) {
  if (op === '+') return (a % 10) + (b % 10) >= 10;
  if (op === '-') return (a % 10) < (b % 10);
  return false;
}

// a op b = c within range, honouring "carry" and times tables.
function fact(c: any): { a: number; b: number; op: string; r: number } {
  const range = c.range || 10, ops: string[] = c.ops?.length ? c.ops : ['+'];
  for (let i = 0; i < 200; i++) {
    const op = pick(ops);
    let a: number, b: number;
    if (op === '×' || op === '÷') {
      const t = pick<number>(c.tables?.length ? c.tables : [2, 3, 4, 5]);
      const k = rand(1, 10);
      if (op === '×') { a = t; b = k; if (Math.random() < 0.5) [a, b] = [b, a]; }
      else { a = t * k; b = t; }
    } else {
      a = rand(0, range); b = rand(0, range);
      if (op === '-' && b > a) [a, b] = [b, a];
    }
    const r = OPS[op](a, b);
    if (r < 0 || (op !== '×' && op !== '÷' && r > range) || !Number.isInteger(r)) continue;
    if (range > 10 && op !== '×' && op !== '÷' && !c.carry && carries(a, b, op)) continue;
    if (range > 10 && a + b < 4) continue;
    if (c.noZero && (a === 0 || b === 0)) continue;
    if (c.atLeast && Math.max(a, b, r) < c.atLeast) continue;
    return { a, b, op, r };
  }
  return { a: 1, b: 1, op: '+', r: 2 };
}

function numberOptions(ans: number, n = 3, spread = 3) {
  const s = new Set([ans]);
  let guard = 0;
  while (s.size < n && guard++ < 50) { const d = ans + pick([-spread, -2, -1, 1, 2, spread, 10, -10].filter((x) => Math.abs(x) <= Math.max(2, spread) || ans >= 20)); if (d >= 0) s.add(d); }
  return shuffle([...s]).map(String);
}

// a ± b ± c with every step inside 0..range (3 số liên tiếp), honouring "carry" like fact().
function chain(c: any): { n: number[]; ops: string[]; r: number } {
  const range = c.range || 10, ops: string[] = (c.ops?.length ? c.ops : ['+', '-']).filter((o: string) => o === '+' || o === '-');
  for (let i = 0; i < 400; i++) {
    const n = [rand(0, range), rand(0, range), rand(0, range)], o = [pick(ops), pick(ops)];
    const s1 = OPS[o[0]](n[0], n[1]), r = OPS[o[1]](s1, n[2]);
    if (s1 < 0 || s1 > range || r < 0 || r > range || n.filter((x) => x === 0).length > (c.noZero ? 0 : 1)) continue;
    if (s1 === 0 && n[0] > 0) continue; // "13 − 13 + 16" reads oddly
    if (c.atLeast && Math.max(...n, s1, r) < c.atLeast) continue;
    if (range > 10 && !c.carry && (carries(n[0], n[1], o[0]) || carries(s1, n[2], o[1]))) continue;
    return { n, ops: o, r };
  }
  return { n: [1, 2, 1], ops: ['+', '-'], r: 2 };
}

function makeQuestion(c0: any, lang: 'vi' | 'en', round = 0, total = 1): Q {
  const c = { ...c0 };
  // "grow": numbers get bigger through the lesson, from `from` up to `range` (1 + 5 … 12 + 15 … 20 + 4).
  if (c.grow) {
    c.range = Math.round((c.from || 5) + ((c.range || 30) - (c.from || 5)) * (total > 1 ? round / (total - 1) : 1));
    c.atLeast = Math.floor(c.range * 0.6); // the biggest number sits near the top of this round's range
    c.noZero = true;
  }
  // "ordered": a single times table read in order first (2 × 1, 2 × 2 … 2 × 10), then mixed.
  if (c.ordered && c.tables?.length === 1 && round < 10) {
    const t = c.tables[0], k = round + 1, div = (c.ops || []).includes('÷');
    const parts: Part[] = div ? [{ t: 'n', v: t * k }, { t: 'op', v: '÷' }, { t: 'n', v: t }, { t: 'op', v: '=' }, { t: 'blank' }] : [{ t: 'n', v: t }, { t: 'op', v: '×' }, { t: 'n', v: k }, { t: 'op', v: '=' }, { t: 'blank' }];
    const ans = div ? k : t * k;
    return { parts, answer: String(ans), options: numberOptions(ans, 4, ans > 20 ? t : 3), prompt: tr('solve', lang) };
  }
  const mode = c.mode || 'equation';
  if (mode === 'chain') {
    const f = chain(c);
    return {
      parts: [{ t: 'n', v: f.n[0] }, { t: 'op', v: f.ops[0] }, { t: 'n', v: f.n[1] }, { t: 'op', v: f.ops[1] }, { t: 'n', v: f.n[2] }, { t: 'op', v: '=' }, { t: 'blank' }],
      answer: String(f.r), options: numberOptions(f.r, (c.range || 10) > 10 ? 4 : 3), prompt: tr('solve', lang),
    };
  }
  const icons: string[] = [...new Set<string>([...(c.icons || []), 'fruits/apple', 'fruits/grape', 'fruits/durian', 'fruits/lemon'])].slice(0, Math.max(3, (c.icons || []).length));
  if (mode === 'compare') {
    const range = c.range || 10;
    const a = rand(0, range), b = Math.random() < 0.2 ? a : rand(0, range);
    const ans = a > b ? '>' : a < b ? '<' : '=';
    const pics = range <= 10 && c.icons?.length;
    const ic = pick(icons);
    return { parts: pics ? [{ t: 'group', c: ic, n: a }, { t: 'blank' }, { t: 'group', c: ic, n: b }] : [{ t: 'n', v: a }, { t: 'blank' }, { t: 'n', v: b }], answer: ans, options: ['>', '<', '='], prompt: tr('compare', lang) };
  }
  if (mode === 'sequence') {
    const range = c.range || 20, len = 6, down = Math.random() < 0.4;
    const start = down ? rand(len - 1, range) : rand(0, range - len + 1);
    const seq = Array.from({ length: len }, (_, i) => (down ? start - i : start + i));
    const hole = rand(1, len - 1);
    return { parts: seq.map((v, i) => (i === hole ? { t: 'blank' } : { t: 'n', v })) as Part[], answer: String(seq[hole]), options: numberOptions(seq[hole]), prompt: tr('missing', lang) };
  }
  if (mode === 'bond') {
    const a = rand(1, 6), b = rand(1, Math.min(6, (c.range || 10) - a) || 1);
    return { parts: [{ t: 'dice', n: a }, { t: 'op', v: '+' }, { t: 'dice', n: b }, { t: 'op', v: '=' }, { t: 'blank' }], answer: String(a + b), options: numberOptions(a + b), prompt: tr('bond', lang) };
  }
  if (mode === 'picture') {
    const ic = pick(icons), a = rand(1, 5), b = rand(1, Math.min(5, (c.range || 10) - a));
    return { parts: [{ t: 'group', c: ic, n: a }, { t: 'op', v: '+' }, { t: 'group', c: ic, n: b }, { t: 'op', v: '=' }, { t: 'blank' }], answer: String(a + b), options: numberOptions(a + b), prompt: tr('solve', lang) };
  }
  if (mode === 'missing') {
    const f = fact(c), ic = pick(icons);
    const hideA = Math.random() < 0.5 || f.op === '÷';
    const hidden = hideA ? f.a : f.b;
    return { parts: [hideA ? { t: 'icon', c: ic } : { t: 'n', v: f.a }, { t: 'op', v: f.op }, hideA ? { t: 'n', v: f.b } : { t: 'icon', c: ic }, { t: 'op', v: '=' }, { t: 'n', v: f.r }], answer: String(hidden), options: numberOptions(hidden), prompt: tr('hidden', lang) };
  }
  if (mode === 'symbol') {
    const range = c.range || 20, ops: string[] = (c.ops?.length ? c.ops : ['+', '-']).filter((o: string) => o === '+' || o === '-');
    for (let i = 0; i < 300; i++) {
      const vals = icons.slice(0, 3).map(() => rand(1, Math.max(2, Math.floor(range / 2))));
      const order = shuffle([0, 1, 2]);
      const o1: string = pick(ops), o2: string = pick(ops);
      const step = OPS[o1](vals[order[0]], vals[order[1]]);
      const r = OPS[o2](step, vals[order[2]]);
      if (step < 0 || r < 0 || r > range) continue;
      return {
        key: icons.slice(0, 3).map((ic, k) => ({ c: ic, v: vals[k] })),
        parts: [{ t: 'icon', c: icons[order[0]] }, { t: 'op', v: o1 }, { t: 'icon', c: icons[order[1]] }, { t: 'op', v: o2 }, { t: 'icon', c: icons[order[2]] }, { t: 'op', v: '=' }, { t: 'blank' }],
        answer: String(r), options: numberOptions(r, 4), prompt: tr('symbol', lang),
      };
    }
  }
  const f = fact(c);
  return { parts: [{ t: 'n', v: f.a }, { t: 'op', v: f.op }, { t: 'n', v: f.b }, { t: 'op', v: '=' }, { t: 'blank' }], answer: String(f.r), options: numberOptions(f.r, (c.range || 10) > 10 ? 4 : 3, f.r > 20 ? 10 : 3), prompt: tr('solve', lang) };
}

function Dice({ n }: { n: number }) {
  const spots: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  return (
    <span style={{ display: 'inline-grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, padding: 10, width: 'clamp(70px, 14cqh, 110px)', height: 'clamp(70px, 14cqh, 110px)', border: '5px solid var(--ink)', borderRadius: 18, background: '#FFF7ED' }}>
      {Array.from({ length: 9 }, (_, i) => <span key={i} style={{ borderRadius: '50%', background: spots[n]?.includes(i) ? '#EF4444' : 'transparent' }} />)}
    </span>
  );
}

export default function MathGame({ game, lang, mascot, onDone, onProgress, setPrompt }: GameProps) {
  const c = game.config;
  const total = c.rounds || 8;
  const timed = c.timer > 0;
  const { round, feedback, answer, correct } = useRounds(total, onProgress, onDone, starsFor);
  const [picked, setPicked] = useState<string | null>(null);
  const [left, setLeft] = useState<number>(c.timer || 0);
  const ended = useRef(false);
  const q = useMemo(() => makeQuestion(c, lang, round, total), [round]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPicked(null); setPrompt(q.prompt); }, [q, setPrompt]);
  useEffect(() => { onProgress(0, total); }, [onProgress, total]);
  useEffect(() => {
    if (!timed) return;
    const id = setInterval(() => setLeft((l) => {
      if (l <= 1 && !ended.current) { ended.current = true; clearInterval(id); onDone({ correct: correct.current, total, stars: starsFor(correct.current, total) }); }
      return Math.max(0, l - 1);
    }), 1000);
    return () => clearInterval(id);
  }, [timed]); // eslint-disable-line react-hooks/exhaustive-deps

  const groupSize = (n: number) => (n <= 3 ? 'clamp(56px, 11cqh, 90px)' : 'clamp(40px, 8cqh, 64px)');
  const board = (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, width: '100%' }}>
      {timed && <span className="pill" style={{ background: left <= 10 ? '#FCA5A5' : '#fff' }}>{tr('secondsLeft', lang, { n: left })}</span>}
      {q.key && (
        <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {q.key.map((k) => <span key={k.c} className="row" style={{ gap: 2, border: '4px solid var(--tomato)', borderRadius: 18, padding: '0 12px 0 2px', background: '#fff' }}><Mascot char={k.c} anim={null} size="clamp(48px, 9cqh, 72px)" /><Big>= {k.v}</Big></span>)}
        </div>
      )}
      <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
        {q.parts.map((p, i) => {
          if (p.t === 'n') return <Big key={i}>{p.v}</Big>;
          if (p.t === 'op') return <Big key={i} color="var(--tomato)">{p.v}</Big>;
          if (p.t === 'blank') return <span key={i} className={feedback === 'good' ? 'pop' : ''}>{feedback === 'good' ? <Big color="var(--green)">{q.answer}</Big> : <Blank />}</span>;
          if (p.t === 'icon') return <Mascot key={i} char={p.c} anim={null} size="clamp(70px, 14cqh, 110px)" />;
          if (p.t === 'dice') return <Dice key={i} n={p.n} />;
          return (
            <span key={i} style={{ display: 'inline-flex', flexWrap: 'wrap', maxWidth: 'min(40%, 260px)', justifyContent: 'center', border: '4px solid #E5E7EB', borderRadius: 18, padding: 4 }}>
              {Array.from({ length: p.n }, (_, k) => <Mascot key={k} char={p.c} anim={null} size={groupSize(p.n)} />)}
              {p.n === 0 && <Big>0</Big>}
            </span>
          );
        })}
      </div>
    </div>
  );
  return (
    <QuizLayout mascot={mascot} feedback={feedback} bubble={feedback === 'good' ? tr('right', lang) : tr('tryAgain', lang)} board={board}
      options={<Options options={q.options.map((o) => ({ key: o, label: o, ok: o === q.answer }))} picked={picked} big={q.options.length <= 3} onPick={(o) => { setPicked(o.key); answer(o.ok); }} />} />
  );
}
