// Levels ("Màn") for the play area. Level 1 is the game exactly as the parent set it up; every level after
// that turns a few knobs (bigger numbers, more cards, longer patterns, more choices, a new random theme).
// Questions inside a level are random already, so no two plays are the same.
// Lessons (Học) keep their fixed content: they follow the school order instead.
import type { GameInfo } from './types';
import { VI_ALPHABET } from './games/shared';
import { SHADOW_POOL } from './games/ShadowGame';
import { RIDDLE_CHARS } from './riddles';

export const PASS_STARS = 2; // same rule as the server (lib/store.ts)
export const MAX_LEVEL = 50;

const FRUITS = ['fruits/apple', 'fruits/orange', 'fruits/strawberry', 'fruits/pear', 'fruits/lemon', 'fruits/grape', 'fruits/banana', 'fruits/durian'];
const ANIMALS = ['animals/cat', 'animals/dog', 'animals/bunny', 'animals/bear', 'animals/pig', 'animals/chick', 'animals/frog', 'animals/panda', 'animals/fox', 'animals/lion'];
const OBJECTS = ['objects/mug', 'objects/book', 'objects/pencil', 'objects/clock', 'objects/backpack', 'objects/ball', 'objects/milk', 'objects/umbrella'];
const THEMES = [FRUITS, ANIMALS, OBJECTS];
const JIGSAW_SIZES = [[2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 4], [6, 4], [6, 5]];
const SHAPE_STEPS = [['circle', 'square', 'triangle', 'rect', 'star', 'heart'], ['diamond', 'oval', 'half'], ['hexagon', 'pentagon', 'moon', 'cross'], ['arrow', 'trapezoid']];
const PATTERNS = ['AB', 'AAB', 'ABB', 'ABC', 'AABB', 'ABCD', 'AABC', 'ABAC'];

const cap = (v: number, max: number) => Math.min(max, Math.max(0, Math.round(v)));
const pickOne = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const shuffle = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function hasLevels(g: GameInfo) {
  if (g.kind !== 'game') return false;
  if (g.template === 'draw' || g.template === 'trace') return false; // drawing is free play
  if (g.template === 'choose' && Array.isArray(g.config.rounds)) return false; // parent wrote the questions
  return true;
}

// The config one level uses. Called once when the level starts, so the random theme stays for the level.
export function levelConfig(g: GameInfo, level: number): Record<string, any> {
  const c: Record<string, any> = { ...g.config };
  const L = Math.max(1, Math.min(MAX_LEVEL, level)) - 1; // steps above level 1
  if (!hasLevels(g) || L === 0) return c;
  const more = (base: number, every: number, max: number) => cap(base + Math.floor(L / every), max);

  switch (g.template) {
    case 'count': {
      c.max = cap((c.max ?? 5) + L, 20);
      c.min = cap(Math.max(c.min ?? 1, Math.floor(c.max / 2) - 1), c.max - 2);
      c.options = L >= 3 ? 4 : c.options || 3;
      c.rounds = more(c.rounds || 5, 3, 10);
      if (L >= 2) c.items = shuffle(pickOne(THEMES)).slice(0, 4); // something new to count
      break;
    }
    case 'memory': {
      c.pairs = cap((c.pairs || 3) + L, 10);
      c.pool = shuffle([...FRUITS, ...ANIMALS, ...OBJECTS]); // different cards every level
      break;
    }
    case 'pattern': {
      const unlocked = PATTERNS.slice(0, Math.min(PATTERNS.length, 1 + L));
      c.kinds = unlocked.slice(-3); // the newest (hardest) patterns this level
      c.options = L >= 2 ? 4 : 3;
      c.rounds = more(c.rounds || 5, 2, 10);
      if (L >= 3) c.pool = pickOne(['colors', ...THEMES.map((t) => shuffle(t))]);
      break;
    }
    case 'choose': {
      c.options = L >= 2 ? 4 : c.options || 3;
      c.rounds = more(c.rounds || 6, 3, 10);
      if (c.auto === 'number') c.max = cap((c.max || 10) + 2 * L, 20);
      else {
        const known = [...new Set([...(c.letters || 'ABC')])];
        const extra = [...VI_ALPHABET].filter((x) => !known.includes(x)).slice(0, 2 * L);
        c.letters = [...known, ...extra].join('');
      }
      break;
    }
    case 'shadow': {
      c.options = 4;
      c.reverse = true; // every other round: here is the shadow, whose is it?
      c.sameKind = L >= 2; // animals among animals look more alike
      c.mirror = L >= 4; // the shadow faces the other way
      c.rounds = more(c.rounds || 6, 2, 10);
      break;
    }
    case 'riddle': {
      c.options = 4;
      c.hard = true;
      c.sameKind = L >= 2;
      c.rounds = more(c.rounds || 5, 2, 10);
      break;
    }
    case 'jigsaw': {
      const base = Math.max(0, JIGSAW_SIZES.findIndex(([a, b]) => a === c.cols && b === c.rows));
      const i = Math.min(JIGSAW_SIZES.length - 1, base + L);
      [c.cols, c.rows] = JIGSAW_SIZES[i];
      c.hint = i < 3; // a faint picture on the board helps the first few levels
      c.pictures = i < 2 ? 2 : 1;
      break;
    }
    case 'shapes': {
      c.shapes = SHAPE_STEPS.slice(0, Math.min(SHAPE_STEPS.length, 1 + L)).flat();
      c.jitter = true;
      c.rotate = L >= 2;
      c.decoys = L >= 4 ? 2 : L >= 2 ? 1 : 0;
      c.sizes = L >= 3;
      c.chars = L >= 3;
      c.outline = L >= 5;
      c.waves = more(c.waves || 3, 2, 6);
      break;
    }
    case 'road': {
      c.lights = cap((c.lights || 2) + Math.ceil(L / 2), 6);
      c.speed = Math.min(24, (c.speed || 12) + L * 0.9);
      c.gap = Math.max(11, (c.gap || 24) - L * 1.8);
      c.yellow = true;
      c.double = L >= 3;
      break;
    }
    case 'math': {
      const ops: string[] = c.ops?.length ? c.ops : ['+'];
      const tables = ops.includes('×') || ops.includes('÷');
      if (tables) c.tables = [...new Set([...(c.tables || [2, 3]), ...[2, 3, 4, 5, 6, 7, 8, 9].slice(0, 2 + L)])];
      else if (c.mode === 'bond' || c.mode === 'picture') c.range = cap((c.range || 10) + L, c.mode === 'bond' ? 12 : 10);
      else {
        const r0 = c.range || 10;
        c.range = cap(Math.ceil((r0 + r0 * 0.35 * L) / 5) * 5, 100);
        if (c.range > 20 && L >= 3) c.carry = true;
        if (c.mode === 'equation' && ops.length === 1 && ops[0] === '+' && L >= 2) c.ops = ['+', '-'];
      }
      if (c.timer > 0) { c.rounds = cap((c.rounds || 10) + L, 25); }
      else c.rounds = more(c.rounds || 8, 3, 12);
      break;
    }
  }
  return c;
}

// Characters later levels may bring in, so they are downloaded with the rest before play starts.
export const LEVEL_CHARS = [...new Set([...FRUITS, ...ANIMALS, ...OBJECTS, ...SHADOW_POOL, ...RIDDLE_CHARS, 'fruits/watermelon', 'fruits/pineapple', 'heroes/star-kid'])];
