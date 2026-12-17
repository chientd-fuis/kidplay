// Built-in games and lessons, created on first start. Parents can edit, hide or copy them.
// Characters are referenced as "<category>/<id>" from public/kidplay/manifest.json.
export type Template = 'count' | 'math' | 'memory' | 'pattern' | 'trace' | 'draw' | 'choose' | 'viet' | 'shadow' | 'riddle' | 'jigsaw' | 'shapes' | 'road';
export type Subject = 'math' | 'reading' | 'writing' | 'drawing' | 'logic' | 'riddle' | 'life';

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

// ---------------- Tiếng Việt word banks (real, child-friendly words; lib split them into âm đầu / vần / dấu)
const W_CV = ['ba', 'bi', 'bo', 'bê', 'bơ', 'ca', 'cô', 'da', 'dê', 'đi', 'đo', 'ho', 'la', 'lê', 'mơ', 'na', 'no', 'nơ', 'ta', 'tô', 've', 'xe', 'xa'];
const W_TONE = ['bà', 'bé', 'bố', 'mẹ', 'cá', 'cò', 'cỏ', 'gà', 'hổ', 'lá', 'mũ', 'nụ', 'cỗ', 'vở', 'dế', 'đỗ', 'hồ', 'rổ', 'tủ', 'vẽ', 'bò', 'củ', 'lọ', 'mè', 'bể', 'hạ', 'vũ', 'sẻ'];
const W_DIGRAPH = ['chó', 'chè', 'cha', 'chị', 'chợ', 'tre', 'trà', 'trẻ', 'trê', 'thỏ', 'thư', 'thơ', 'thả', 'nhà', 'nho', 'nhổ', 'nhỏ', 'ngà', 'ngô', 'ngủ', 'ngõ',
  'nghé', 'nghỉ', 'nghe', 'khế', 'khỉ', 'kho', 'phở', 'phố', 'pha', 'ghế', 'ghi', 'ghẹ', 'gió', 'già', 'giỏ', 'quả', 'quê', 'quà'];
const W_DIPH_1 = ['mía', 'đĩa', 'bìa', 'lúa', 'cua', 'rùa', 'múa', 'ngựa', 'dừa', 'mưa', 'cưa', 'sữa'];
const W_DIPH_2 = ['biển', 'tiền', 'điện', 'viết', 'diều', 'buồn', 'cuộn', 'chuột', 'muối', 'chuối', 'vườn', 'lươn', 'đường', 'trường', 'tưới', 'người'];
const W_RIME_OPEN = ['hai', 'tai', 'voi', 'đôi', 'bơi', 'túi', 'gạo', 'mèo', 'rau', 'cầu', 'tay', 'cây', 'kêu', 'rìu'];
const W_RIME_NASAL = ['bàn', 'cam', 'làng', 'bánh', 'khăn', 'cân', 'con', 'trống', 'sông', 'xinh', 'chim', 'kem', 'tằm', 'đèn'];
const W_RIME_STOP = ['hát', 'bát', 'lạc', 'sách', 'mắt', 'mật', 'cột', 'ngọt', 'bút', 'vẹt', 'tết', 'cặp', 'tháp', 'hộp', 'lịch'];
const W_RIME_HARD = ['hoa', 'loa', 'khoẻ', 'xoè', 'thuỷ', 'xoài', 'khoai', 'toán', 'ngoan', 'hoàng', 'thuyền', 'xuân'];
const V = (key: string, title: any, config: any, thumb: string, ages: number[], unit: any) => L(key, title, 'viet', config, thumb, 'reading', ages, unit);
const U_DIGRAPH = t('Âm ghép', 'Letter pairs'), U_TONE = t('Dấu thanh', 'Tone marks'), U_DIPH = t('Nguyên âm đôi', 'Double vowels'),
  U_RIME = t('Vần', 'Rhymes'), U_BLEND = t('Ghép âm', 'Blending'), U_SPELL = t('Đánh vần', 'Spelling'), U_TABLES = t('Bảng cửu chương', 'Times tables');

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

  G('shadow', t('Bóng của ai?', 'Whose shadow?'), 'shadow', { rounds: 6, options: 3 }, 'animals/lion', 'logic', [3, 4, 5, 6, 7]),
  G('jigsaw', t('Ghép tranh', 'Jigsaw'), 'jigsaw', { cols: 2, rows: 2, pictures: 2, hint: true }, 'animals/panda', 'logic', [3, 4, 5, 6, 7, 8, 9, 10]),
  G('shapes', t('Xếp hình', 'Shape sorter'), 'shapes', { waves: 3 }, 'heroes/star-kid', 'logic', [3, 4, 5, 6, 7, 8]),
  G('road-bike', t('Đạp xe an toàn', 'Safe cycling'), 'road', { vehicle: 'bike', lights: 2, speed: 8, gap: 26 }, 'heroes/leafy', 'life', [4, 5, 6, 7, 8, 9, 10]),
  G('road-car', t('Lái ô tô an toàn', 'Safe driving'), 'road', { vehicle: 'car', lights: 2, speed: 12, gap: 24 }, 'heroes/bolt', 'life', [5, 6, 7, 8, 9, 10]),
  G('riddle-animals', t('Đố vui con vật', 'Animal riddles'), 'riddle', { kinds: ['animals'], rounds: 5, options: 4 }, 'animals/fox', 'riddle', [4, 5, 6, 7, 8, 9, 10]),
  G('riddle-fruits', t('Đố vui trái cây', 'Fruit riddles'), 'riddle', { kinds: ['fruits'], rounds: 5, options: 4 }, 'fruits/pineapple', 'riddle', [4, 5, 6, 7, 8, 9, 10]),
  G('riddle-objects', t('Đố vui đồ vật', 'Object riddles'), 'riddle', { kinds: ['objects'], rounds: 5, options: 4 }, 'objects/umbrella', 'riddle', [4, 5, 6, 7, 8, 9, 10]),
  G('riddle-mix', t('Câu đố dân gian', 'Folk riddles'), 'riddle', { rounds: 6, options: 4, hard: true }, 'heroes/moonlight', 'riddle', [6, 7, 8, 9, 10]),
  // ---------------- lessons (Học), in order per subject
  L('l-num-1-5', t('Số 1 đến 5', 'Numbers 1 to 5'), 'choose', { auto: 'number', max: 5, rounds: 5, options: 3 }, 'numbers/3', 'math', [3, 4], t('Làm quen với số', 'Meet the numbers')),
  L('l-count-5', t('Đếm đến 5', 'Count to 5'), 'count', { items: FRUITS, min: 1, max: 5, rounds: 5, options: 3 }, 'fruits/orange', 'math', [3, 4], t('Làm quen với số', 'Meet the numbers')),
  L('l-trace-lines', t('Tô nét cơ bản', 'Tracing lines'), 'trace', { chars: ['|', '—', '/', 'O'], rounds: 4 }, 'objects/pencil', 'writing', [3, 4], t('Nét cơ bản', 'Basic strokes')),
  L('l-count-10', t('Đếm đến 10', 'Count to 10'), 'count', { items: ANIMALS, min: 4, max: 10, rounds: 6, options: 3 }, 'animals/cat', 'math', [4, 5], t('Số đến 10', 'Numbers to 10')),
  L('l-trace-digits', t('Tô chữ số 0–9', 'Trace digits 0–9'), 'trace', { chars: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], rounds: 5 }, 'numbers/2', 'writing', [4, 5], t('Viết số', 'Writing numbers')),
  L('l-letters-vi', t('Chữ A, Ă, Â, B, C', 'Letters A to C'), 'choose', { auto: 'letter', letters: 'AĂÂBC', rounds: 6, options: 3 }, 'letters/a-breve', 'reading', [4, 5], t('Bảng chữ cái', 'The alphabet')),

  // Tiếng Việt: âm ghép → dấu thanh → ghép âm → đánh vần → vần → nguyên âm đôi (easy to hard)
  V('l-vi-tone-1', t('Dấu huyền, dấu sắc', 'Grave and acute'), { mode: 'tone', tones: ['ngang', 'huyền', 'sắc'], words: [...W_CV, ...W_TONE], rounds: 8, options: 3 }, 'letters/a', [5, 6], U_TONE),
  V('l-vi-blend-1', t('Ghép âm: b + a = ba', 'Blend: b + a'), { mode: 'blend', words: W_CV, rounds: 8, options: 3 }, 'letters/b', [5, 6], U_BLEND),
  V('l-vi-spell-1', t('Đánh vần tiếng dễ', 'Spell easy words'), { mode: 'spell', words: ['ba', 'bà', 'bố', 'mẹ', 'cá', 'gà', 'bé', 'lá', 'xe', 'nơ', 'cô', 'dê'], rounds: 6, options: 3 }, 'letters/m', [5, 6], U_SPELL),
  V('l-vi-digraph-1', t('Âm ghép: ch, tr, th', 'Pairs: ch, tr, th'), { mode: 'part', part: 'onset', items: ['ch', 'tr', 'th'], words: W_DIGRAPH, rounds: 8, options: 3 }, 'letters/c', [5, 6], U_DIGRAPH),
  V('l-vi-digraph-2', t('Âm ghép: nh, ng, ngh, kh', 'Pairs: nh, ng, ngh, kh'), { mode: 'part', part: 'onset', items: ['nh', 'ng', 'ngh', 'kh'], words: W_DIGRAPH, rounds: 8, options: 3 }, 'letters/n', [5, 6], U_DIGRAPH),
  V('l-vi-digraph-3', t('Âm ghép: ph, gh, gi, qu', 'Pairs: ph, gh, gi, qu'), { mode: 'part', part: 'onset', items: ['ph', 'gh', 'gi', 'qu'], words: W_DIGRAPH, rounds: 8, options: 4 }, 'letters/g', [6], U_DIGRAPH),
  V('l-vi-tone-2', t('Dấu hỏi, dấu ngã, dấu nặng', 'Hook, tilde, dot'), { mode: 'tone', tones: ['hỏi', 'ngã', 'nặng', 'huyền', 'sắc'], words: [...W_TONE, ...W_DIGRAPH], rounds: 8, options: 4 }, 'letters/o', [5, 6], U_TONE),
  V('l-vi-tone-3', t('Đủ 5 dấu thanh', 'All five tones'), { mode: 'tone', words: [...W_CV, ...W_TONE, ...W_DIGRAPH, ...W_RIME_NASAL], rounds: 10, options: 4 }, 'letters/o-horn', [6, 7], U_TONE),
  V('l-vi-blend-2', t('Ghép âm có dấu', 'Blend with tones'), { mode: 'blend', words: W_TONE, rounds: 8, options: 4 }, 'letters/d-stroke', [6], U_BLEND),
  V('l-vi-blend-3', t('Ghép âm ghép: ch, nh, th…', 'Blend letter pairs'), { mode: 'blend', words: W_DIGRAPH, rounds: 8, options: 4 }, 'letters/h', [6], U_BLEND),
  V('l-vi-spell-2', t('Đánh vần âm ghép', 'Spell letter pairs'), { mode: 'spell', words: W_DIGRAPH, rounds: 6, options: 3 }, 'letters/t', [6], U_SPELL),
  V('l-vi-rime-1', t('Vần ai, oi, ao, eo…', 'Rhymes ai, oi, ao…'), { mode: 'part', part: 'rime', items: ['ai', 'oi', 'ôi', 'ơi', 'ui', 'ao', 'eo', 'au', 'âu', 'ay', 'ây', 'êu', 'iu'], words: W_RIME_OPEN, rounds: 8, options: 3 }, 'letters/i', [6], U_RIME),
  V('l-vi-rime-2', t('Vần an, am, ang, anh…', 'Rhymes an, am, ang…'), { mode: 'part', part: 'rime', items: ['an', 'am', 'ang', 'anh', 'ăn', 'ân', 'on', 'ông', 'inh', 'im', 'em', 'ăm', 'en'], words: W_RIME_NASAL, rounds: 8, options: 4 }, 'letters/a-circ', [6], U_RIME),
  V('l-vi-rime-3', t('Vần at, ac, ap, ach…', 'Rhymes at, ac, ap…'), { mode: 'part', part: 'rime', items: ['at', 'ac', 'ap', 'ach', 'ăt', 'ât', 'ôt', 'ot', 'ut', 'et', 'êt', 'ăp', 'ôp', 'ich'], words: W_RIME_STOP, rounds: 8, options: 4 }, 'letters/a-breve', [6, 7], U_RIME),
  V('l-vi-blend-4', t('Ghép vần: an, at, ong…', 'Blend rhymes'), { mode: 'blend', words: [...W_RIME_OPEN, ...W_RIME_NASAL, ...W_RIME_STOP], rounds: 8, options: 4 }, 'letters/e-circ', [6, 7], U_BLEND),
  V('l-vi-diph-1', t('Nguyên âm đôi: ia, ua, ưa', 'Double vowels ia, ua, ưa'), { mode: 'part', part: 'rime', items: ['ia', 'ua', 'ưa'], words: W_DIPH_1, rounds: 8, options: 3 }, 'letters/u-horn', [6, 7], U_DIPH),
  V('l-vi-diph-2', t('Nguyên âm đôi: iê, uô, ươ', 'Double vowels iê, uô, ươ'), { mode: 'part', part: 'rime', items: ['iên', 'iêt', 'iêu', 'uôn', 'uôt', 'uôi', 'ươn', 'ương', 'ươi'], words: W_DIPH_2, rounds: 8, options: 4 }, 'letters/o-circ', [6, 7], U_DIPH),
  V('l-vi-spell-3', t('Đánh vần vần khó', 'Spell harder rhymes'), { mode: 'spell', words: [...W_RIME_NASAL, ...W_RIME_STOP, ...W_DIPH_1], rounds: 6, options: 4 }, 'letters/v', [6, 7], U_SPELL),
  V('l-vi-rime-4', t('Vần khó: oa, oe, uy, oan…', 'Hard rhymes oa, oe, uy…'), { mode: 'part', part: 'rime', items: ['oa', 'oe', 'uy', 'oai', 'oan', 'oang', 'uyên', 'uân'], words: W_RIME_HARD, rounds: 8, options: 4 }, 'letters/y', [7], U_RIME),
  V('l-vi-spell-4', t('Đánh vần nguyên âm đôi', 'Spell double vowels'), { mode: 'spell', words: [...W_DIPH_2, ...W_RIME_HARD], rounds: 6, options: 4 }, 'letters/q', [7], U_SPELL),
  L('l-trace-abc', t('Tô chữ A, Ă, Â', 'Trace A, Ă, Â'), 'trace', { chars: ['A', 'Ă', 'Â', 'B', 'C'], rounds: 5 }, 'letters/a', 'writing', [5], t('Viết chữ cái', 'Writing letters')),
  L('l-sequence', t('Số còn thiếu trong dãy', 'Missing number in a row'), 'math', { mode: 'sequence', range: 20, rounds: 6 }, 'numbers/7', 'math', [5, 6], t('Dãy số', 'Number lines')),
  L('l-compare', t('So sánh lớn hơn, bé hơn', 'Greater or smaller'), 'math', { mode: 'compare', range: 10, rounds: 8, icons: FRUITS }, 'numbers/8', 'math', [5, 6], t('So sánh', 'Comparing')),
  L('l-bond', t('Tách gộp trong 10', 'Number bonds to 10'), 'math', { mode: 'bond', range: 10, rounds: 8 }, 'numbers/5', 'math', [5, 6], t('Tách gộp số', 'Number bonds')),
  L('l-picture-add', t('Cộng bằng hình', 'Adding with pictures'), 'math', { mode: 'picture', range: 10, ops: ['+'], rounds: 8, icons: FRUITS }, 'fruits/pear', 'math', [5, 6], t('Phép cộng', 'Addition')),
  L('l-add-10', t('Cộng trừ trong 10', 'Add and subtract to 10'), 'math', { mode: 'equation', range: 10, ops: ['+', '-'], carry: false, rounds: 8 }, 'numbers/1', 'math', [6], t('Phép cộng, phép trừ', 'Add and subtract')),
  L('l-add-20', t('Cộng trừ trong 20', 'Add and subtract to 20'), 'math', { mode: 'equation', range: 20, ops: ['+', '-'], carry: false, rounds: 8 }, 'numbers/2', 'math', [6, 7], t('Phép cộng, phép trừ', 'Add and subtract')),
  L('l-chain-10', t('Cộng trừ 3 số trong 10', 'Three numbers to 10'), 'math', { mode: 'chain', range: 10, ops: ['+', '-'], rounds: 8 }, 'numbers/3', 'math', [6], t('Phép cộng, phép trừ', 'Add and subtract')),
  L('l-grow-30', t('Số lớn dần đến 30', 'Growing numbers to 30'), 'math', { mode: 'equation', grow: true, from: 5, range: 30, ops: ['+', '-'], carry: false, rounds: 10 }, 'numbers/7', 'math', [6, 7], t('Phép cộng, phép trừ', 'Add and subtract')),
  L('l-chain-20', t('Cộng trừ 3 số trong 20', 'Three numbers to 20'), 'math', { mode: 'chain', range: 20, ops: ['+', '-'], rounds: 8 }, 'numbers/2', 'math', [6, 7], t('Phép cộng, phép trừ', 'Add and subtract')),
  L('l-chain-30', t('Cộng trừ 3 số trong 30', 'Three numbers to 30'), 'math', { mode: 'chain', range: 30, ops: ['+', '-'], rounds: 8 }, 'numbers/3', 'math', [7], t('Số đến 100', 'Numbers to 100')),
  L('l-grow-chain-30', t('3 số lớn dần đến 30', 'Three growing numbers'), 'math', { mode: 'chain', grow: true, from: 6, range: 30, ops: ['+', '-'], rounds: 10 }, 'numbers/8', 'math', [7], t('Số đến 100', 'Numbers to 100')),
  L('l-add-30', t('Cộng trừ trong 30', 'Add and subtract to 30'), 'math', { mode: 'equation', range: 30, ops: ['+', '-'], carry: false, rounds: 8 }, 'numbers/3', 'math', [7], t('Số đến 100', 'Numbers to 100')),
  L('l-add-50', t('Cộng trừ trong 50', 'Add and subtract to 50'), 'math', { mode: 'equation', range: 50, ops: ['+', '-'], carry: false, rounds: 8 }, 'numbers/4', 'math', [7], t('Số đến 100', 'Numbers to 100')),
  L('l-add-100-carry', t('Cộng trừ có nhớ trong 100', 'Carrying to 100'), 'math', { mode: 'equation', range: 100, ops: ['+', '-'], carry: true, rounds: 8 }, 'numbers/9', 'math', [8], t('Có nhớ', 'Carrying')),
  L('l-symbol', t('Toán ký hiệu hình', 'Picture code maths'), 'math', { mode: 'symbol', range: 20, ops: ['+', '-'], rounds: 6, icons: ['animals/frog', 'objects/ball', 'fruits/lemon'] }, 'animals/frog', 'math', [7, 8], t('Tư duy', 'Thinking')),
  L('l-missing', t('Tìm số ẩn', 'Find the hidden number'), 'math', { mode: 'missing', range: 20, ops: ['+', '-'], rounds: 8, icons: ['objects/milk', 'objects/clock'] }, 'objects/milk', 'math', [7, 8], t('Tư duy', 'Thinking')),
  L('l-table-2', t('Bảng nhân 2', '2 times table'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 14, tables: [2], ordered: true }, 'numbers/2', 'math', [7, 8], U_TABLES),
  L('l-table-3', t('Bảng nhân 3', '3 times table'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 14, tables: [3], ordered: true }, 'numbers/3', 'math', [7, 8], U_TABLES),
  L('l-table-4', t('Bảng nhân 4', '4 times table'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 14, tables: [4], ordered: true }, 'numbers/4', 'math', [7, 8], U_TABLES),
  L('l-table-5', t('Bảng nhân 5', '5 times table'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 14, tables: [5], ordered: true }, 'numbers/5', 'math', [7, 8], U_TABLES),
  L('l-table-6', t('Bảng nhân 6', '6 times table'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 14, tables: [6], ordered: true }, 'numbers/6', 'math', [8, 9], U_TABLES),
  L('l-table-7', t('Bảng nhân 7', '7 times table'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 14, tables: [7], ordered: true }, 'numbers/7', 'math', [8, 9], U_TABLES),
  L('l-table-8', t('Bảng nhân 8', '8 times table'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 14, tables: [8], ordered: true }, 'numbers/8', 'math', [8, 9], U_TABLES),
  L('l-table-9', t('Bảng nhân 9', '9 times table'), 'math', { mode: 'equation', range: 100, ops: ['×'], rounds: 14, tables: [9], ordered: true }, 'numbers/9', 'math', [8, 9], U_TABLES),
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
