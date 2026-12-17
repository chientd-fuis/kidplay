'use client';
// Client helpers for the child's side: characters, preloading, voice, sounds, words.

// Test builds (NEXT_PUBLIC_E2E=1) mark right answers so tests/e2e.mjs can play every game.
export const E2E = process.env.NEXT_PUBLIC_E2E === '1';

export type Lang = 'vi' | 'en';
export type Expr = 'smile' | 'happy' | 'wow' | 'wink';
export type Bi = { vi: string; en: string };

export const AGE_LOOK: Record<number, { char: string; bg: string }> = {
  3: { char: 'animals/chick', bg: '#FDE68A' },
  4: { char: 'animals/bunny', bg: '#FBCFE8' },
  5: { char: 'animals/cat', bg: '#FED7AA' },
  6: { char: 'animals/bear', bg: '#E7D3BF' },
  7: { char: 'animals/fox', bg: '#FDBA74' },
  8: { char: 'animals/panda', bg: '#BFDBFE' },
  9: { char: 'animals/lion', bg: '#FDE68A' },
  10: { char: 'heroes/star-kid', bg: '#FCA5A5' },
};

export const charUrl = (ref: string, expr: Expr = 'smile') => {
  // Only names from the character pack, so a game config can never point the page at another file.
  const [cat, id] = /^[a-z]+\/[a-z0-9-]+$/.test(ref || '') ? ref.split('/') : ['animals', 'cat'];
  return `/kidplay/2d/${cat}/${id}_${expr}.svg`;
};

// ---------------------------------------------------------------- SVG cache (filled once by preload)
const svgCache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();
export function getSvg(url: string): string | undefined { return svgCache.get(url); }
export function loadSvg(url: string): Promise<string> {
  if (svgCache.has(url)) return Promise.resolve(svgCache.get(url)!);
  if (!inflight.has(url)) {
    inflight.set(url, fetch(url).then((r) => (r.ok ? r.text() : '')).then((t) => { svgCache.set(url, t); return t; }).catch(() => ''));
  }
  return inflight.get(url)!;
}

// Every character a config mentions, in the expressions games use.
export function charsInConfig(cfg: any): string[] {
  const out = new Set<string>();
  const walk = (v: any) => {
    if (typeof v === 'string' && /^[a-z]+\/[a-z0-9-]+$/.test(v)) out.add(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(cfg);
  return [...out];
}

export async function preload(tasks: (() => Promise<any>)[], onProgress: (done: number, total: number) => void) {
  let done = 0;
  const total = tasks.length;
  onProgress(0, total);
  const queue = [...tasks];
  const worker = async () => {
    while (queue.length) {
      const t = queue.shift()!;
      try { await t(); } catch { /* a missing file must not stop the game */ }
      onProgress(++done, total);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
}

// ---------------------------------------------------------------- voice
let voices: SpeechSynthesisVoice[] = [];
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const load = () => { voices = window.speechSynthesis.getVoices(); };
  load();
  window.speechSynthesis.onvoiceschanged = load;
}
export function speak(text: string, lang: Lang) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
  // A question mark makes the voice lift the last word, which bends its tone: "gì?" comes out as "gi".
  // Vietnamese tones carry the meaning, so questions are read flat, like a teacher asking.
  const u = new SpeechSynthesisUtterance(lang === 'vi' ? text.replace(/\s*\?/g, '.') : text);
  u.lang = lang === 'vi' ? 'vi-VN' : 'en-US';
  if (!voices.length) voices = window.speechSynthesis.getVoices(); // the list may arrive after the first word
  const v = voices.find((x) => x.lang.toLowerCase().startsWith(lang === 'vi' ? 'vi' : 'en'));
  if (v) u.voice = v;
  else if (lang === 'vi' && voices.length) return; // no Vietnamese voice on this device: stay silent rather than garble
  u.rate = 0.9;
  u.pitch = 1.15;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

// ---------------------------------------------------------------- sounds (made on the fly, no files)
let ctx: AudioContext | null = null;
let muted = false;
export const setMuted = (m: boolean) => { muted = m; try { localStorage.setItem('kp_muted', m ? '1' : '0'); } catch {} };
export const isMuted = () => { try { muted = localStorage.getItem('kp_muted') === '1'; } catch {} return muted; };
// iOS only allows sound after a tap: call this from the first tap (the PIN keypad does).
export function unlockAudio() {
  try { ctx = ctx || new (window.AudioContext || (window as any).webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch {}
}
function tone(freq: number, dur: number, when = 0, type: OscillatorType = 'sine', vol = 0.18) {
  if (muted || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  const t0 = ctx.currentTime + when;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
export const sfx = {
  tap: () => tone(660, 0.08, 0, 'triangle', 0.12),
  good: () => { tone(523, 0.12); tone(659, 0.12, 0.1); tone(784, 0.2, 0.2); },
  bad: () => { tone(300, 0.15, 0, 'square', 0.08); tone(220, 0.2, 0.12, 'square', 0.08); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, i * 0.11, 'triangle')),
};

// ---------------------------------------------------------------- words
const W = {
  chooseAge: ['Bé mấy tuổi rồi nhỉ?', 'How old are you?'],
  tapAge: ['Chạm vào số tuổi của con nhé', 'Tap your age'],
  years: ['tuổi', 'years'],
  closedByParent: ['Bố mẹ chưa mở', 'Not open yet'],
  enterPin: ['Nhập mã bí mật 4 số nhé!', 'Type the 4-number secret code!'],
  askParent: ['Bố mẹ biết mã này đó', 'Mum or dad knows it'],
  wrongPin: ['Chưa đúng, thử lại nhé', 'Not quite, try again'],
  lockedPin: ['Hỏi bố mẹ nhé! Chờ một chút', 'Ask mum or dad! Wait a moment'],
  rightPin: ['Đúng rồi! Giỏi quá!', 'Correct! Well done!'],
  otherAge: ['Đổi bạn khác', 'Someone else'],
  del: ['Xóa', 'Del'],
  loading: ['Đang chuẩn bị đồ chơi…', 'Getting the toys ready…'],
  hello: ['Chào bé!', 'Hello!'],
  area: ['Khu', 'Age'],
  minutesLeft: ['Còn {n} phút', '{n} min left'],
  learn: ['Học', 'Learn'],
  play: ['Chơi', 'Play'],
  todayLessons: ['Hôm nay {a}/{b} bài', 'Today {a}/{b}'],
  newLesson: ['Bài mới', 'New lesson'],
  review: ['Bài ôn', 'Review'],
  allDone: ['Xong hết rồi! Siêu quá!', 'All done! Amazing!'],
  continueLearn: ['Học bài tiếp', 'Next lesson'],
  learnMap: ['Bản đồ học tập', 'Learning map'],
  learnFirst: ['Học xong bài hôm nay để mở khu Chơi nhé', 'Finish today’s lesson to open Play'],
  parentMade: ['Bố mẹ tạo', 'From mum & dad'],
  all: ['Tất cả', 'All'],
  math: ['Số', 'Numbers'], reading: ['Chữ', 'Letters'], writing: ['Viết', 'Writing'], drawing: ['Vẽ', 'Drawing'], logic: ['Tư duy', 'Thinking'], riddle: ['Đố vui', 'Riddles'], life: ['An toàn', 'Safety'],
  start: ['Bắt đầu', 'Start'],
  great: ['Giỏi quá!', 'Great job!'],
  goodTry: ['Cố gắng lắm!', 'Good try!'],
  score: ['Đúng {a} / {b} câu', '{a} of {b} correct'],
  again: ['Chơi lại', 'Play again'],
  home: ['Về nhà', 'Home'],
  next: ['Bài tiếp', 'Next'],
  timeUp: ['Hết giờ chơi hôm nay rồi', 'Play time is over for today'],
  seeTomorrow: ['Nghỉ mắt và hẹn bé ngày mai nhé!', 'Rest your eyes, see you tomorrow!'],
  closedHours: ['Bây giờ chưa phải giờ chơi', 'It is not play time now'],
  openAt: ['Hẹn bé lúc {t} nhé!', 'See you at {t}!'],
  restEyes: ['Nghỉ mắt một chút nào!', 'Time to rest your eyes!'],
  ok: ['Được rồi', 'OK'],
  right: ['Đúng rồi!', 'Correct!'],
  tryAgain: ['Thử lại nhé!', 'Try again!'],
  nextQ: ['Câu tiếp theo', 'Next'],
  howMany: ['Có mấy {x}?', 'How many {x}?'],
  things: ['bạn', 'friends'],
  findLetter: ['Tìm chữ {x}', 'Find the letter {x}'],
  findNumber: ['Tìm số {x}', 'Find the number {x}'],
  whatNext: ['Tiếp theo là gì?', 'What comes next?'],
  findPairs: ['Lật thẻ tìm hai hình giống nhau', 'Find the matching pairs'],
  trace: ['Tô theo nét chấm nhé', 'Trace the dotted shape'],
  clear: ['Xóa', 'Clear'],
  done: ['Xong', 'Done'],
  save: ['Lưu tranh', 'Save picture'],
  saved: ['Đã lưu vào phòng tranh!', 'Saved to the gallery!'],
  connectDots: ['Chạm các chấm theo số 1, 2, 3…', 'Tap the dots in order 1, 2, 3…'],
  mirror: ['Vẽ một bên, bên kia tự hiện ra', 'Draw one side, the other appears'],
  freeDraw: ['Vẽ gì cũng được!', 'Draw anything!'],
  compare: ['Điền dấu lớn hơn, bé hơn hay bằng', 'Bigger, smaller or equal?'],
  missing: ['Số còn thiếu là số mấy?', 'Which number is missing?'],
  bond: ['Hai số này gộp lại được mấy?', 'What do these make together?'],
  symbol: ['Mỗi hình là một số. Tính nhé!', 'Each picture is a number. Work it out!'],
  hidden: ['Hình này là số mấy?', 'Which number is the picture?'],
  solve: ['Tính nhé!', 'Solve it!'],
  question: ['Câu {a}/{b}', 'Question {a}/{b}'],
  secondsLeft: ['{n} giây', '{n} s'],
} as const;
export type WordKey = keyof typeof W;
export function tr(key: WordKey, lang: Lang, vars: Record<string, any> = {}) {
  let s: string = W[key][lang === 'vi' ? 0 : 1];
  for (const [k, v] of Object.entries(vars)) s = s.replace('{' + k + '}', String(v));
  return s;
}
export const bi = (b: Bi | undefined, lang: Lang) => (b ? (lang === 'en' ? b.en || b.vi : b.vi) : '');

export const shuffle = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
export const rand = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const starsFor = (correct: number, total: number) => (total === 0 ? 3 : correct / total >= 0.9 ? 3 : correct / total >= 0.6 ? 2 : 1);

// Names used when a voice reads a character ("Có mấy quả táo?").
export const CHAR_NAMES: Record<string, Bi> = {
  'fruits/apple': { vi: 'quả táo', en: 'apples' }, 'fruits/orange': { vi: 'quả cam', en: 'oranges' }, 'fruits/banana': { vi: 'quả chuối', en: 'bananas' },
  'fruits/strawberry': { vi: 'quả dâu', en: 'strawberries' }, 'fruits/watermelon': { vi: 'miếng dưa hấu', en: 'watermelons' }, 'fruits/pineapple': { vi: 'quả dứa', en: 'pineapples' },
  'fruits/durian': { vi: 'quả sầu riêng', en: 'durians' }, 'fruits/pear': { vi: 'quả lê', en: 'pears' }, 'fruits/lemon': { vi: 'quả chanh', en: 'lemons' }, 'fruits/grape': { vi: 'quả nho', en: 'grapes' },
  'animals/cat': { vi: 'bạn mèo', en: 'cats' }, 'animals/dog': { vi: 'bạn chó', en: 'dogs' }, 'animals/bunny': { vi: 'bạn thỏ', en: 'bunnies' }, 'animals/bear': { vi: 'bạn gấu', en: 'bears' },
  'animals/pig': { vi: 'bạn heo', en: 'pigs' }, 'animals/chick': { vi: 'bạn gà con', en: 'chicks' }, 'animals/frog': { vi: 'bạn ếch', en: 'frogs' }, 'animals/panda': { vi: 'bạn gấu trúc', en: 'pandas' },
  'animals/fox': { vi: 'bạn cáo', en: 'foxes' }, 'animals/lion': { vi: 'bạn sư tử', en: 'lions' },
  'objects/mug': { vi: 'cái cốc', en: 'mugs' }, 'objects/book': { vi: 'quyển sách', en: 'books' }, 'objects/pencil': { vi: 'cái bút chì', en: 'pencils' }, 'objects/clock': { vi: 'cái đồng hồ', en: 'clocks' },
  'objects/backpack': { vi: 'cái ba lô', en: 'backpacks' }, 'objects/ball': { vi: 'quả bóng', en: 'balls' }, 'objects/milk': { vi: 'hộp sữa', en: 'milk cartons' }, 'objects/umbrella': { vi: 'cái ô', en: 'umbrellas' },
};

// ---------------------------------------------------------------- landscape
// Children's screens are landscape. Where the browser allows it (Android), the first tap goes full screen and
// locks the screen sideways; elsewhere (iPhone) the CSS in globals.css draws the screen turned 90°.
export async function goLandscape() {
  if (typeof window === 'undefined' || !matchMedia('(pointer: coarse)').matches) return;
  const o: any = screen.orientation;
  if (!o?.lock) return;
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); } catch {}
  try { await o.lock('landscape'); } catch {}
}
// The parent area may be used upright again.
export function releaseLandscape() {
  if (typeof window === 'undefined') return;
  try { (screen.orientation as any)?.unlock?.(); } catch {}
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

// Pointer position inside an element, in the element's own (unturned) pixels, also when the screen is turned 90°.
export function localXY(e: { clientX: number; clientY: number }, el: Element): [number, number] {
  const r = el.getBoundingClientRect();
  const box = el.closest('.kid');
  const turned = !!box && getComputedStyle(box).transform !== 'none';
  return turned ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top];
}
