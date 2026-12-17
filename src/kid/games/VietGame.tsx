'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '@/components/Icon';
import { sfx, starsFor } from '@/lib/client/kid';
import { Options, QuizLayout, useRounds } from './shared';
import { parse, partChoices, soundName, spelling, toneChoices, toneRime, TONES, wordChoices, type Syllable, type Tone } from '../viet';
import type { GameProps } from '../types';

// Vietnamese reading (Tiếng Việt lớp 1). One template, four kinds of lesson:
//  part  – "Tiếng chó có âm đầu gì?" / "Tiếng biển có vần gì?" (âm ghép, nguyên âm đôi, vần)
//  tone  – "Tiếng bà có dấu gì?" or "Chọn tiếng có dấu hỏi" (huyền, sắc, hỏi, ngã, nặng)
//  blend – ghép âm: ch + o + dấu sắc = ?
//  spell – đánh vần: build the word (âm đầu → vần → dấu), then hear "chờ – o – cho – sắc – chó"
type Mode = 'part' | 'tone' | 'blend' | 'spell';
type Step = 'onset' | 'rime' | 'tone';

const shuffle = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const toneLabel = (t: Tone) => (t === 'ngang' ? 'không dấu' : 'dấu ' + t);
const t2 = (t: Tone) => (t === 'ngang' ? 'không có dấu' : 'có dấu ' + t);

// The word with its onset in red and its rhyme (with the tone) in blue.
function Word({ s, show = true, size = 'clamp(64px, 16cqh, 132px)' }: { s: Syllable; show?: boolean; size?: string }) {
  return (
    <span style={{ fontSize: size, fontWeight: 800, lineHeight: 1, letterSpacing: 2 }}>
      {show ? <><span style={{ color: 'var(--tomato)' }}>{s.onset}</span><span style={{ color: 'var(--blue)' }}>{toneRime(s.rime, s.tone)}</span></> : s.word}
    </span>
  );
}
function Chip({ children, color = '#fff', dim = false }: { children: React.ReactNode; color?: string; dim?: boolean }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 'clamp(64px, 13cqh, 110px)', height: 'clamp(64px, 13cqh, 110px)', padding: '0 14px', border: `5px ${dim ? 'dashed' : 'solid'} var(--ink)`, borderRadius: 20, background: color, fontSize: 'clamp(30px, 7cqh, 58px)', fontWeight: 800, color: dim ? '#9CA3AF' : 'var(--ink)' }}>{children}</span>;
}
// The tone mark itself (` ´ ? ~ .), big, with its name underneath: children learn the mark, not the word.
export function ToneMark({ t, size = '1em', name = true, row = false }: { t: Tone; size?: string; name?: boolean; row?: boolean }) {
  const ink = { stroke: 'currentColor', strokeWidth: 9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const mark: Record<Tone, React.ReactNode> = {
    ngang: <rect x={12} y={12} width={36} height={36} rx={8} {...ink} strokeWidth={5} strokeDasharray="7 6" opacity={0.45} />,
    huyền: <path d="M20 12 L40 46" {...ink} />,
    sắc: <path d="M40 12 L20 46" {...ink} />,
    hỏi: <path d="M18 20 C18 6 44 6 44 20 C44 31 30 30 30 42" {...ink} />,
    ngã: <path d="M6 36 C14 16 25 16 30 30 C35 44 46 44 54 24" {...ink} />,
    nặng: <circle cx={30} cy={32} r={12} fill="currentColor" />,
  };
  return (
    <span style={{ display: 'inline-flex', flexDirection: row ? 'row' : 'column', alignItems: 'center', gap: row ? '0.35em' : 0, lineHeight: 1 }}>
      <svg viewBox="0 0 60 60" style={{ width: size, height: size, color: t === 'ngang' ? 'var(--ink)' : 'var(--tomato)' }}>{mark[t]}</svg>
      {name && <span style={{ fontSize: row ? 'clamp(20px, 4.6cqh, 32px)' : `calc(${size} * 0.3)`, fontWeight: 800, marginTop: row ? 0 : 2 }}>{t === 'ngang' ? 'không dấu' : t}</span>}
    </span>
  );
}
const Plus = ({ c = '+' }: { c?: string }) => <span style={{ fontSize: 'clamp(32px, 7cqh, 56px)', fontWeight: 800, color: 'var(--tomato)' }}>{c}</span>;

export default function VietGame({ game, lang, mascot, onDone, onProgress, setPrompt, say }: GameProps) {
  const c = game.config;
  const mode: Mode = c.mode || 'part';
  const total = c.rounds || 6;
  const n = Math.max(2, Math.min(4, c.options || 3));
  const items: string[] = c.items || [];
  const tones: Tone[] = (c.tones?.length ? c.tones : TONES) as Tone[];
  const { round, feedback, answer } = useRounds(total, onProgress, onDone, starsFor);
  const [picked, setPicked] = useState<string | null>(null);
  const [at, setAt] = useState({ round: 0, step: 0 }); // spelling step, tied to its round
  const step = at.round === round ? at.step : 0;
  const order = useRef<Syllable[]>([]);

  // The lesson's words, shuffled once and walked through (repeating if there are fewer words than rounds).
  const words = useMemo<Syllable[]>(() => {
    let all: Syllable[] = (c.words || []).map((w: string) => parse(w));
    if (mode === 'part' && items.length) all = all.filter((s: Syllable) => items.includes(c.part === 'rime' ? s.rime : s.onset));
    if (mode === 'tone') {
      if (c.tones?.length) all = all.filter((s: Syllable) => tones.includes(s.tone));
      // every tone gets its turn, rather than mostly "không dấu"
      const groups = TONES.map((t) => shuffle(all.filter((s) => s.tone === t))).filter((g) => g.length);
      const mixed: Syllable[] = [];
      while (groups.some((g) => g.length)) for (const g of shuffle(groups)) if (g.length) mixed.push(g.shift()!);
      return mixed.length ? mixed : [parse('bà')];
    }
    return all.length ? all : [parse('ba')];
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const s = useMemo(() => {
    if (!order.current.length) order.current = mode === 'tone' ? [...words] : shuffle(words);
    return order.current.shift()!;
  }, [round, words]);

  // Spelling steps for this word (no onset step for words like "ăn").
  const steps: Step[] = useMemo(() => (s.onset ? ['onset', 'rime', 'tone'] : ['rime', 'tone']), [s]);
  const variant = useMemo(() => Math.random() < 0.5, [round]); // tone lessons: two ways to ask
  const q = useMemo(() => {
    const allWords = words;
    if (mode === 'part') {
      const kind = c.part === 'rime' ? 'rime' : 'onset';
      const ans = kind === 'rime' ? s.rime : s.onset;
      return {
        text: `Tiếng "${s.word}" có ${kind === 'rime' ? 'vần' : 'âm đầu'} gì?`, speech: `Tiếng ${s.word} có ${kind === 'rime' ? 'vần' : 'âm đầu'} gì?`,
        options: partChoices(kind, ans, items, n).map((o) => ({ key: o, label: o, ok: o === ans, say: soundName(o) })),
      };
    }
    if (mode === 'tone') {
      if (variant) {
        return {
          text: `Tiếng "${s.word}" có dấu gì?`, speech: `Tiếng ${s.word} có dấu gì?`,
          options: toneChoices(s.tone, tones, n).map((t) => ({ key: t, label: <ToneMark t={t} size="clamp(34px, 8cqh, 62px)" row />, ok: t === s.tone, say: toneLabel(t) })),
        };
      }
      const forms = toneChoices(s.tone, tones, n).map((t) => s.onset + toneRime(s.rime, t));
      return {
        text: `Chọn tiếng ${t2(s.tone)}`, speech: `Chọn tiếng ${t2(s.tone)}`,
        options: forms.map((w) => ({ key: w, label: w, ok: w === s.word, say: w })),
      };
    }
    if (mode === 'blend') {
      const onsets = [...new Set(allWords.map((w) => w.onset).filter(Boolean))], rimes = [...new Set(allWords.map((w) => w.rime))];
      return {
        text: 'Ghép thành tiếng gì?', speech: [s.onset && soundName(s.onset), s.rime, s.tone !== 'ngang' && toneLabel(s.tone)].filter(Boolean).join(', ') + '. Ghép thành tiếng gì?',
        options: wordChoices(s, n, onsets, rimes).map((w) => ({ key: w, label: w, ok: w === s.word, say: w })),
      };
    }
    // spell: one step at a time
    const st = steps[step] || 'tone';
    const onsets = [...new Set(allWords.map((w) => w.onset).filter(Boolean))], rimes = [...new Set(allWords.map((w) => w.rime))];
    if (st === 'onset') return { text: `"${s.word}": âm đầu là gì?`, speech: `Tiếng ${s.word}. Âm đầu là gì?`, options: partChoices('onset', s.onset, onsets, n).map((o) => ({ key: o, label: o, ok: o === s.onset, say: soundName(o) })) };
    if (st === 'rime') return { text: `"${s.word}": vần là gì?`, speech: `Vần là gì?`, options: partChoices('rime', s.rime, rimes, n).map((o) => ({ key: o, label: o, ok: o === s.rime, say: o })) };
    return { text: `"${s.word}": dấu gì?`, speech: `Dấu gì?`, options: toneChoices(s.tone, tones, n).map((t) => ({ key: t, label: <ToneMark t={t} size="clamp(34px, 8cqh, 62px)" row />, ok: t === s.tone, say: toneLabel(t) })) };
  }, [s, step, variant]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPicked(null); setPrompt(q.text, q.speech); }, [q, setPrompt]);
  useEffect(() => { onProgress(0, total); }, [onProgress, total]);

  const done = feedback === 'good';
  const pick = (o: { key: string; ok: boolean; say: string }) => {
    setPicked(o.key);
    if (!o.ok) { answer(false); return; }
    if (mode === 'spell' && step < steps.length - 1) { sfx.good(); say(o.say); setTimeout(() => setAt({ round, step: step + 1 }), 500); return; }
    if (mode === 'spell') say(spelling(s).join(', '));
    else if (mode === 'part') say(`${o.say}. ${s.word}`);
    else say(s.word);
    answer(true);
  };

  // ---------------------------------------------------------------- board
  let board: React.ReactNode;
  const hear = <button className="btn round sun" aria-label="Nghe tiếng" onClick={() => say(s.word)}><Icon name="sound" /></button>;
  if (mode === 'blend') {
    board = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {s.onset && <><Chip color="#FEE2E2">{s.onset}</Chip><Plus /></>}
          <Chip color="#DBEAFE">{s.rime}</Chip>
          {s.tone !== 'ngang' && <><Plus /><Chip color="#FEF3C7"><ToneMark t={s.tone} size="1.15em" /></Chip></>}
          <Plus c="=" />
          {done ? <span className="pop"><Word s={s} size="clamp(48px, 11cqh, 96px)" /></span> : <Chip dim>?</Chip>}
        </div>
      </div>
    );
  } else if (mode === 'spell') {
    const got = (st: Step) => steps.indexOf(st) < step || done;
    board = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <div className="row" style={{ gap: 14 }}><Word s={s} show={done} />{hear}</div>
        <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          {s.onset && <><Chip color={got('onset') ? '#FEE2E2' : '#fff'} dim={!got('onset')}>{got('onset') ? s.onset : '?'}</Chip><Plus /></>}
          <Chip color={got('rime') ? '#DBEAFE' : '#fff'} dim={!got('rime')}>{got('rime') ? s.rime : '?'}</Chip><Plus />
          <Chip color={got('tone') ? '#FEF3C7' : '#fff'} dim={!got('tone')}>{got('tone') ? <ToneMark t={s.tone} size="1.15em" /> : '?'}</Chip>
        </div>
        {done && <div className="pop" style={{ fontSize: 'clamp(20px, 4.5cqh, 34px)', fontWeight: 800, color: 'var(--green)', textAlign: 'center' }}>{spelling(s).join(' – ')}</div>}
      </div>
    );
  } else {
    board = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <div className="row" style={{ gap: 14 }}>{mode === 'tone' && !variant && !done ? <Chip dim>?</Chip> : <Word s={s} show={done} />}{hear}</div>
        {done && mode === 'part' && <div className="pop" style={{ fontSize: 'clamp(20px, 4.5cqh, 34px)', fontWeight: 800, color: 'var(--green)' }}>{spelling(s).join(' – ')}</div>}
      </div>
    );
  }

  return (
    <QuizLayout mascot={mascot} feedback={feedback} bubble={done ? 'Đúng rồi!' : 'Thử lại nhé!'} board={board}
      options={<Options options={q.options.map((o) => ({ key: o.key, label: o.label as React.ReactNode, ok: o.ok }))} picked={picked} big={q.options.every((o) => typeof o.label !== 'string' || o.label.length <= 4)}
        onPick={(o) => pick(q.options.find((x) => x.key === o.key)!)} />} />
  );
}
