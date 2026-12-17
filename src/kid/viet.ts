// Vietnamese phonics for the reading lessons: split a syllable into âm đầu (onset), vần (rhyme) and dấu (tone),
// put a tone mark back on the right vowel, and say how a teacher spells it ("chờ – o – cho – sắc – chó").

export const TONES = ['ngang', 'huyền', 'sắc', 'hỏi', 'ngã', 'nặng'] as const;
export type Tone = (typeof TONES)[number];
const MARK: Record<Tone, string> = { ngang: '', huyền: '̀', sắc: '́', hỏi: '̉', ngã: '̃', nặng: '̣' };
const MARK_TONE: Record<string, Tone> = { '̀': 'huyền', '́': 'sắc', '̉': 'hỏi', '̃': 'ngã', '̣': 'nặng' };
// The tone as children see it on the letter a.
export const TONE_SAMPLE: Record<Tone, string> = { ngang: 'a', huyền: 'à', sắc: 'á', hỏi: 'ả', ngã: 'ã', nặng: 'ạ' };

// Longest first, so "ngh" wins over "ng" and "ng" over "n".
export const ONSETS = ['ngh', 'ch', 'gh', 'gi', 'kh', 'ng', 'nh', 'ph', 'qu', 'th', 'tr', 'b', 'c', 'd', 'đ', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'x'];
const VOWELS = 'aăâeêioôơuưy';

// How a teacher reads an onset or a vowel on its own.
const ONSET_NAME: Record<string, string> = {
  b: 'bờ', c: 'cờ', k: 'ca', d: 'dờ', đ: 'đờ', g: 'gờ', gh: 'gờ kép', gi: 'di', h: 'hờ', kh: 'khờ', l: 'lờ', m: 'mờ', n: 'nờ',
  ng: 'ngờ', ngh: 'ngờ kép', nh: 'nhờ', p: 'pờ', ph: 'phờ', qu: 'quờ', r: 'rờ', s: 'sờ', t: 'tờ', th: 'thờ', tr: 'trờ', v: 'vờ', x: 'xờ', ch: 'chờ',
};
const VOWEL_NAME: Record<string, string> = { ă: 'á', â: 'ớ', y: 'i dài', iê: 'ia', yê: 'ia', uô: 'ua', ươ: 'ưa' };
export const soundName = (s: string) => ONSET_NAME[s] || VOWEL_NAME[s] || s;

export type Syllable = { word: string; onset: string; rime: string; tone: Tone; base: string };

const nfd = (s: string) => s.normalize('NFD');
const nfc = (s: string) => s.normalize('NFC');

// "chó" → { onset: "ch", rime: "o", tone: "sắc", base: "cho" }
export function parse(word: string): Syllable {
  const w = word.trim().toLowerCase();
  let tone: Tone = 'ngang';
  const base = nfc([...nfd(w)].filter((ch) => { const t = MARK_TONE[ch]; if (t) tone = t; return !t; }).join(''));
  let onset = ONSETS.find((o) => base.startsWith(o)) || '';
  // "gìn" is g + in, not gi + n; "quả" is qu + a.
  if (onset === 'gi' && ![...base.slice(2)].some((ch) => VOWELS.includes(ch))) onset = 'g';
  return { word: w, onset, rime: base.slice(onset.length), tone, base };
}

// Put the tone mark on the right vowel of a rhyme (school rule): ơ/ê/â/ă/ô/ư first, a closed rhyme on its
// last vowel, oa/oe/uy/uê on the second, two other vowels on the first, three on the middle.
export function toneRime(rime: string, tone: Tone): string {
  if (tone === 'ngang') return rime;
  const chars = [...rime];
  const idx = chars.map((c, i) => (VOWELS.includes(c) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return rime;
  let at = idx.find((i) => chars[i] === 'ơ') ?? idx.filter((i) => 'êâăôư'.includes(chars[i])).pop();
  if (at == null) {
    const closed = idx[idx.length - 1] < chars.length - 1;
    if (closed || idx.length === 1) at = idx[idx.length - 1];
    else if (idx.length === 2) at = ['oa', 'oe', 'uy'].includes(chars[idx[0]] + chars[idx[1]]) ? idx[1] : idx[0];
    else at = idx[1];
  }
  chars[at] = nfc(chars[at] + MARK[tone]);
  return chars.join('');
}
export const build = (onset: string, rime: string, tone: Tone) => onset + toneRime(rime, tone);

// "chờ – o – cho – sắc – chó" (no tone part for ngang; no onset part for "ăn").
export function spelling(s: Syllable): string[] {
  const parts: string[] = [];
  if (s.onset) parts.push(soundName(s.onset));
  parts.push(s.rime);
  if (s.onset) parts.push(s.base);
  if (s.tone !== 'ngang') parts.push(s.tone, s.word);
  return parts;
}

// Look-alike / sound-alike parts make the wrong answers worth thinking about.
const NEAR_ONSET: Record<string, string[]> = {
  ch: ['tr', 'th', 'nh', 'c'], tr: ['ch', 'th', 't'], th: ['t', 'tr', 'kh', 'ch'], nh: ['n', 'ng', 'ch'], ng: ['ngh', 'nh', 'n'], ngh: ['ng', 'gh', 'nh'],
  kh: ['k', 'h', 'th'], ph: ['p', 'b', 'th'], gh: ['g', 'ngh', 'kh'], gi: ['d', 'r', 'x'], qu: ['c', 'k', 'h'], d: ['đ', 'gi', 'r'], đ: ['d', 'b'],
  s: ['x', 'r'], x: ['s', 'ch'], r: ['d', 'gi', 'l'], l: ['n', 'r'], n: ['l', 'nh', 'm'], b: ['đ', 'p', 'd'], c: ['k', 'qu', 'g'], k: ['c', 'kh', 'h'],
  g: ['gh', 'c', 'ng'], h: ['kh', 'th'], m: ['n', 'b'], t: ['th', 'tr', 'đ'], v: ['b', 'ph'],
};
export const RIMES = [
  'a', 'ă', 'â', 'e', 'ê', 'i', 'o', 'ô', 'ơ', 'u', 'ư', 'y',
  'ai', 'ao', 'au', 'âu', 'ay', 'ây', 'eo', 'êu', 'ia', 'iu', 'oi', 'ôi', 'ơi', 'ua', 'ui', 'ưa', 'ưi', 'ưu',
  'am', 'ăm', 'âm', 'em', 'êm', 'im', 'om', 'ôm', 'ơm', 'um', 'an', 'ăn', 'ân', 'en', 'ên', 'in', 'on', 'ôn', 'ơn', 'un',
  'ang', 'ăng', 'âng', 'ong', 'ông', 'ung', 'ưng', 'anh', 'ênh', 'inh',
  'ap', 'ăp', 'âp', 'ep', 'êp', 'ip', 'op', 'ôp', 'ơp', 'up', 'at', 'ăt', 'ât', 'et', 'êt', 'it', 'ot', 'ôt', 'ơt', 'ut', 'ưt',
  'ac', 'ăc', 'âc', 'oc', 'ôc', 'uc', 'ưc', 'ach', 'êch', 'ich',
  'iên', 'iêt', 'iêng', 'iêc', 'iêm', 'iêp', 'iêu', 'yên', 'yêu', 'uôn', 'uôt', 'uông', 'uôc', 'uôi', 'uôm', 'ươn', 'ươt', 'ương', 'ươc', 'ươi', 'ươu', 'ươm',
  'oa', 'oe', 'uê', 'uy', 'oai', 'oay', 'oan', 'oăn', 'oat', 'oăt', 'oang', 'oăng', 'oanh', 'oach', 'uân', 'uât', 'uyên', 'uyêt', 'uynh', 'uych',
];

const shuffle = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const closeness = (a: string, b: string) => { let n = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) n++; else break; return n * 10 - Math.abs(a.length - b.length) + Math.random(); };

// `n` choices for one part, the answer included: lesson items first, then look-alikes.
export function partChoices(kind: 'onset' | 'rime', answer: string, items: string[], n: number): string[] {
  const near = kind === 'onset' ? NEAR_ONSET[answer] || [] : [...RIMES].filter((r) => r !== answer).sort((x, y) => closeness(answer, y) - closeness(answer, x)).slice(0, 6);
  const pool = [...new Set([...shuffle(items.filter((x) => x !== answer)), ...shuffle(near), ...shuffle(kind === 'onset' ? ONSETS : RIMES)])].filter((x) => x !== answer);
  return shuffle([answer, ...pool.slice(0, n - 1)]);
}
export function toneChoices(answer: Tone, tones: Tone[], n: number): Tone[] {
  const pool = [...new Set([...shuffle(tones.filter((t) => t !== answer)), ...shuffle(TONES.filter((t) => t !== answer))])];
  return shuffle([answer, ...pool.slice(0, n - 1)]);
}
// Real-looking wrong words for "ghép âm": same parts with one of them changed.
export function wordChoices(s: Syllable, n: number, onsets: string[], rimes: string[]): string[] {
  const out = new Set<string>([s.word]);
  const tries = shuffle([
    ...TONES.filter((t) => t !== s.tone).map((t) => build(s.onset, s.rime, t)),
    ...partChoices('onset', s.onset || 'b', onsets, 4).filter((o) => o !== s.onset && s.onset).map((o) => build(o, s.rime, s.tone)),
    ...partChoices('rime', s.rime, rimes, 4).filter((r) => r !== s.rime).map((r) => build(s.onset, r, s.tone)),
  ]);
  for (const w of tries) { if (out.size >= n) break; out.add(w); }
  return shuffle([...out]);
}
