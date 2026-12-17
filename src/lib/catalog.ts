// Built-in games and lessons, created on first start. Parents can edit, hide or copy them.
// Characters are referenced as "<category>/<id>" from public/kidplay/manifest.json.
export type Template = 'count' | 'math' | 'memory' | 'pattern' | 'trace' | 'draw' | 'choose';
export type Subject = 'math' | 'reading' | 'writing' | 'drawing' | 'logic';

export interface GameSeed {
  key: string;
  title: { vi: string; en: string };
  template: Template;
  config: Record<string, any>;
  thumb: string; // character, e.g. "fruits/apple"
  kind: 'game' | 'lesson';
  subject: Subject;
  ages: number[];
  unit?: { vi: string; en: string };
}

const FRUITS = ['fruits/apple', 'fruits/orange', 'fruits/strawberry', 'fruits/pear', 'fruits/lemon', 'fruits/grape'];
const ANIMALS = ['animals/cat', 'animals/dog', 'animals/bunny', 'animals/bear', 'animals/pig', 'animals/chick', 'animals/frog', 'animals/panda', 'animals/fox', 'animals/lion'];
const OBJECTS = ['objects/mug', 'objects/book', 'objects/pencil', 'objects/clock', 'objects/backpack', 'objects/ball', 'objects/milk', 'objects/umbrella'];

const t = (vi: string, en: string) => ({ vi, en });
const G = (key: string, title: any, template: Template, config: any, thumb: string, subject: Subject, ages: number[]): GameSeed =>
  ({ key, title, template, config, thumb, kind: 'game', subject, ages });
const L = (key: string, title: any, template: Template, config: any, thumb: string, subject: Subject, ages: number[], unit: any): GameSeed =>
  ({ key, title, template, config, thumb, kind: 'lesson', subject, ages, unit });

export const CATALOG: GameSeed[] = [
  // ---------------- games (Chơi)
  G('count-fruit', t('Đếm trái cây', 'Count the fruit'), 'count', { items: FRUITS, min: 1, max: 5, rounds: 5, options: 3 }, 'fruits/apple', 'math', [3, 4]),
  G('count-animals', t('Đếm con vật', 'Count the animals'), 'count', { items: ANIMALS, min: 1, max: 10, rounds: 6, options: 3 }, 'animals/chick', 'math', [4, 5]),
  G('memory-3', t('Lật thẻ tìm cặp', 'Memory match'), 'memory', { pairs: 3, pool: ANIMALS }, 'animals/bunny', 'logic', [3, 4]),
  G('memory-6', t('Lật thẻ siêu trí nhớ', 'Super memory'), 'memory', { pairs: 6, pool: [...FRUITS, ...ANIMALS] }, 'animals/panda', 'logic', [6, 7, 8]),
  G('memory-8', t('Lật thẻ thử thách', 'Memory challenge'), 'memory', { pairs: 8, pool: [...FRUITS, ...ANIMALS, ...OBJECTS] }, 'animals/fox', 'logic', [9, 10]),
  G('pattern-color', t('Quy luật màu', 'Colour patterns'), 'pattern', { rounds: 5, kinds: ['AB'], pool: 'colors' }, 'fruits/grape', 'logic', [4, 5]),
  G('pattern-fruit', t('Quy luật trái cây', 'Fruit patterns'), 'pattern', { rounds: 6, kinds: ['AB', 'AAB', 'ABC'], pool: FRUITS }, 'fruits/strawberry', 'logic', [5, 6, 7]),
  G('find-letter', t('Tìm chữ cái', 'Find the letter'), 'choose', { auto: 'letter', rounds: 6, options: 3 }, 'letters/a', 'reading', [4, 5]),
  G('find-number', t('Tìm số', 'Find the number'), 'choose', { auto: 'number', max: 10, rounds: 6, options: 3 }, 'numbers/5', 'math', [3, 4]),
  G('free-draw', t('Bảng vẽ tự do', 'Free drawing'), 'draw', { mode: 'free' }, 'objects/pencil', 'drawing', [3, 4, 5, 6, 7, 8, 9, 10]),
  G('dots-shapes', t('Nối chấm thành hình', 'Connect the dots'), 'draw', { mode: 'dots', shapes: ['star', 'heart', 'house', 'fish'] }, 'objects/book', 'drawing', [4, 5, 6]),
  G('mirror-draw', t('Vẽ đối xứng', 'Mirror drawing'), 'draw', { mode: 'symmetry' }, 'animals/frog', 'drawing', [6, 7, 8, 9, 10]),
  G('race-10', t('Đua xe tính nhẩm', 'Maths race'), 'math', { mode: 'equation', range: 10, ops: ['+', '-'], carry: false, rounds: 10, timer: 0 }, 'objects/ball', 'math', [6]),
  G('race-100', t('Đua xe trong 100', 'Race to 100'), 'math', { mode: 'equation', range: 100, ops: ['+', '-'], carry: false, rounds: 10 }, 'objects/ball', 'math', [7, 8]),
  G('symbol-20', t('Mật mã trái cây', 'Fruit code'), 'math', { mode: 'symbol', range: 20, ops: ['+', '-'], rounds: 6, icons: ['fruits/apple', 'fruits/grape', 'fruits/durian'] }, 'fruits/durian', 'math', [7, 8, 9]),
  G('times-table', t('Bảng cửu chương', 'Times tables'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 10, tables: [2, 3, 4, 5] }, 'numbers/5', 'math', [8, 9]),
  G('mental-60', t('Thử thách tính nhẩm', 'Mental maths sprint'), 'math', { mode: 'equation', range: 100, ops: ['+', '-', '×'], carry: true, rounds: 15, timer: 60 }, 'heroes/bolt', 'math', [9, 10]),
  G('hidden-number', t('Tìm số ẩn', 'Mystery number'), 'math', { mode: 'missing', range: 20, ops: ['+', '-'], rounds: 8, icons: ['objects/milk', 'objects/umbrella', 'objects/clock'] }, 'objects/clock', 'math', [7, 8, 9, 10]),

  // ---------------- lessons (Học), in order per subject
  L('l-num-1-5', t('Số 1 đến 5', 'Numbers 1 to 5'), 'choose', { auto: 'number', max: 5, rounds: 5, options: 3 }, 'numbers/3', 'math', [3, 4], t('Làm quen với số', 'Meet the numbers')),
  L('l-count-5', t('Đếm đến 5', 'Count to 5'), 'count', { items: FRUITS, min: 1, max: 5, rounds: 5, options: 3 }, 'fruits/orange', 'math', [3, 4], t('Làm quen với số', 'Meet the numbers')),
  L('l-trace-lines', t('Tô nét cơ bản', 'Tracing lines'), 'trace', { chars: ['|', '—', '/', 'O'], rounds: 4 }, 'objects/pencil', 'writing', [3, 4], t('Nét cơ bản', 'Basic strokes')),
  L('l-count-10', t('Đếm đến 10', 'Count to 10'), 'count', { items: ANIMALS, min: 4, max: 10, rounds: 6, options: 3 }, 'animals/cat', 'math', [4, 5], t('Số đến 10', 'Numbers to 10')),
  L('l-trace-digits', t('Tô chữ số 0–9', 'Trace digits 0–9'), 'trace', { chars: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], rounds: 5 }, 'numbers/2', 'writing', [4, 5], t('Viết số', 'Writing numbers')),
  L('l-letters-vi', t('Chữ A, Ă, Â, B, C', 'Letters A to C'), 'choose', { auto: 'letter', letters: 'AĂÂBC', rounds: 6, options: 3 }, 'letters/a-breve', 'reading', [4, 5], t('Bảng chữ cái', 'The alphabet')),
  L('l-trace-abc', t('Tô chữ A, Ă, Â', 'Trace A, Ă, Â'), 'trace', { chars: ['A', 'Ă', 'Â', 'B', 'C'], rounds: 5 }, 'letters/a', 'writing', [5], t('Viết chữ cái', 'Writing letters')),
  L('l-sequence', t('Số còn thiếu trong dãy', 'Missing number in a row'), 'math', { mode: 'sequence', range: 20, rounds: 6 }, 'numbers/7', 'math', [5, 6], t('Dãy số', 'Number lines')),
  L('l-compare', t('So sánh lớn hơn, bé hơn', 'Greater or smaller'), 'math', { mode: 'compare', range: 10, rounds: 8, icons: FRUITS }, 'numbers/8', 'math', [5, 6], t('So sánh', 'Comparing')),
  L('l-bond', t('Tách gộp trong 10', 'Number bonds to 10'), 'math', { mode: 'bond', range: 10, rounds: 8 }, 'numbers/5', 'math', [5, 6], t('Tách gộp số', 'Number bonds')),
  L('l-picture-add', t('Cộng bằng hình', 'Adding with pictures'), 'math', { mode: 'picture', range: 10, ops: ['+'], rounds: 8, icons: FRUITS }, 'fruits/pear', 'math', [5, 6], t('Phép cộng', 'Addition')),
  L('l-add-10', t('Cộng trừ trong 10', 'Add and subtract to 10'), 'math', { mode: 'equation', range: 10, ops: ['+', '-'], carry: false, rounds: 8 }, 'numbers/1', 'math', [6], t('Phép cộng, phép trừ', 'Add and subtract')),
  L('l-add-20', t('Cộng trừ trong 20', 'Add and subtract to 20'), 'math', { mode: 'equation', range: 20, ops: ['+', '-'], carry: false, rounds: 8 }, 'numbers/2', 'math', [6, 7], t('Phép cộng, phép trừ', 'Add and subtract')),
  L('l-add-30', t('Cộng trừ trong 30', 'Add and subtract to 30'), 'math', { mode: 'equation', range: 30, ops: ['+', '-'], carry: false, rounds: 8 }, 'numbers/3', 'math', [7], t('Số đến 100', 'Numbers to 100')),
  L('l-add-50', t('Cộng trừ trong 50', 'Add and subtract to 50'), 'math', { mode: 'equation', range: 50, ops: ['+', '-'], carry: false, rounds: 8 }, 'numbers/4', 'math', [7], t('Số đến 100', 'Numbers to 100')),
  L('l-add-100-carry', t('Cộng trừ có nhớ trong 100', 'Carrying to 100'), 'math', { mode: 'equation', range: 100, ops: ['+', '-'], carry: true, rounds: 8 }, 'numbers/9', 'math', [8], t('Có nhớ', 'Carrying')),
  L('l-symbol', t('Toán ký hiệu hình', 'Picture code maths'), 'math', { mode: 'symbol', range: 20, ops: ['+', '-'], rounds: 6, icons: ['animals/frog', 'objects/ball', 'fruits/lemon'] }, 'animals/frog', 'math', [7, 8], t('Tư duy', 'Thinking')),
  L('l-missing', t('Tìm số ẩn', 'Find the hidden number'), 'math', { mode: 'missing', range: 20, ops: ['+', '-'], rounds: 8, icons: ['objects/milk', 'objects/clock'] }, 'objects/milk', 'math', [7, 8], t('Tư duy', 'Thinking')),
  L('l-times-2-5', t('Bảng nhân 2 đến 5', 'Times tables 2 to 5'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 10, tables: [2, 3, 4, 5] }, 'numbers/6', 'math', [8, 9], t('Phép nhân', 'Multiplication')),
  L('l-times-6-9', t('Bảng nhân 6 đến 9', 'Times tables 6 to 9'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 10, tables: [6, 7, 8, 9] }, 'numbers/9', 'math', [9, 10], t('Phép nhân', 'Multiplication')),
  L('l-divide', t('Phép chia trong bảng', 'Division facts'), 'math', { mode: 'equation', range: 100, ops: ['÷'], rounds: 10, tables: [2, 3, 4, 5, 6, 7, 8, 9] }, 'numbers/4', 'math', [9, 10], t('Phép chia', 'Division')),
  L('l-trace-words', t('Viết từ: mẹ, bà, cá', 'Write words'), 'trace', { chars: ['mẹ', 'bà', 'cá', 'gà'], rounds: 4 }, 'letters/m', 'writing', [6, 7], t('Viết từ', 'Writing words')),
  L('l-trace-upper', t('Viết chữ hoa', 'Capital letters'), 'trace', { chars: ['Đ', 'Ê', 'Ô', 'Ơ', 'Ư'], rounds: 5 }, 'letters/d-stroke', 'writing', [6, 7], t('Viết chữ cái', 'Writing letters')),
  L('l-en-letters', t('Chữ cái tiếng Anh', 'English letters'), 'choose', { auto: 'letter', letters: 'FJWZ', lang: 'en', rounds: 6, options: 3 }, 'letters/w', 'reading', [6, 7, 8], t('Tiếng Anh', 'English')),
  L('l-draw-mirror', t('Vẽ đối xứng', 'Symmetry drawing'), 'draw', { mode: 'symmetry' }, 'animals/frog', 'drawing', [7, 8, 9, 10], t('Tập vẽ', 'Drawing')),
  L('l-draw-dots', t('Nối chấm theo số', 'Dot to dot'), 'draw', { mode: 'dots', shapes: ['star', 'heart', 'house', 'fish'] }, 'objects/book', 'drawing', [4, 5, 6], t('Tập vẽ', 'Drawing')),
  L('l-memory-logic', t('Trí nhớ và quy luật', 'Memory and patterns'), 'pattern', { rounds: 6, kinds: ['AB', 'AAB', 'ABC', 'ABB'], pool: [...FRUITS, ...ANIMALS] }, 'animals/panda', 'logic', [8, 9, 10], t('Tư duy', 'Thinking')),
];

export const DEFAULT_LIMIT: Record<number, number> = { 3: 20, 4: 20, 5: 30, 6: 45, 7: 45, 8: 45, 9: 45, 10: 45 };
