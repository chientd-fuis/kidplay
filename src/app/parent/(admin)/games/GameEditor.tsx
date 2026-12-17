'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import GameHost from '@/kid/GameHost';
import { charUrl, speak } from '@/lib/client/kid';

const AGES = [3, 4, 5, 6, 7, 8, 9, 10];
const TEMPLATES = [
  { id: 'count', name: 'Đếm và chọn số', desc: 'Hiện vài nhân vật, bé đếm rồi chạm số đúng.', ages: '3–5 tuổi', thumb: 'fruits/apple' },
  { id: 'math', name: 'Toán tự sinh đề', desc: 'Cộng trừ nhân chia, số ẩn, so sánh, dãy số, tách gộp, toán ký hiệu hình.', ages: '5–10 tuổi', thumb: 'numbers/5' },
  { id: 'choose', name: 'Chọn đúng', desc: 'Tìm chữ, tìm số, hoặc tự viết câu hỏi có hình và đáp án.', ages: '3–10 tuổi', thumb: 'letters/a' },
  { id: 'memory', name: 'Lật thẻ tìm cặp', desc: 'Chọn nhân vật làm thẻ, chọn số cặp.', ages: '3–10 tuổi', thumb: 'animals/bunny' },
  { id: 'pattern', name: 'Quy luật', desc: 'Màu hoặc nhân vật lặp theo quy luật, bé chọn cái tiếp theo.', ages: '4–10 tuổi', thumb: 'fruits/grape' },
  { id: 'trace', name: 'Tập viết', desc: 'Gõ chữ, số hoặc từ; app tạo bài tô theo nét và chấm điểm.', ages: '3–8 tuổi', thumb: 'objects/pencil' },
  { id: 'viet', name: 'Tiếng Việt', desc: 'Âm ghép, vần, dấu thanh, ghép âm, đánh vần: gõ các tiếng, app tự tách âm đầu, vần, dấu.', ages: '5–7 tuổi', thumb: 'letters/a' },
  { id: 'shadow', name: 'Bóng của ai', desc: 'Bé tìm cái bóng đúng của con vật, trái cây, đồ vật.', ages: '3–7 tuổi', thumb: 'animals/lion' },
  { id: 'riddle', name: 'Câu đố dân gian', desc: 'App đọc câu đố, bé chọn 1 trong 4 hình.', ages: '4–10 tuổi', thumb: 'animals/fox' },
  { id: 'jigsaw', name: 'Ghép tranh', desc: 'Kéo các mảnh ghép vào đúng chỗ, càng lên màn càng nhiều mảnh.', ages: '3–10 tuổi', thumb: 'animals/panda' },
  { id: 'shapes', name: 'Xếp hình', desc: 'Kéo hình vào đúng lỗ; xong 3 hình lại có 3 hình mới.', ages: '3–8 tuổi', thumb: 'objects/ball' },
  { id: 'road', name: 'Đường an toàn 3D', desc: 'Đạp xe hoặc lái ô tô 3 làn, tránh vật cản, dừng khi đèn đỏ.', ages: '4–10 tuổi', thumb: 'heroes/bolt' },
  { id: 'draw', name: 'Vẽ', desc: 'Vẽ tự do, vẽ đối xứng hoặc nối chấm thành hình.', ages: '3–10 tuổi', thumb: 'objects/book' },
];
const DEFAULTS: Record<string, any> = {
  count: { items: ['fruits/apple', 'fruits/strawberry', 'fruits/orange'], min: 1, max: 5, rounds: 5, options: 3 },
  math: { mode: 'equation', range: 10, ops: ['+', '-'], carry: false, rounds: 8, timer: 0, icons: ['fruits/apple', 'fruits/strawberry', 'fruits/durian'], tables: [2, 3, 4, 5] },
  memory: { pairs: 3, pool: ['animals/cat', 'animals/dog', 'animals/bunny', 'animals/bear', 'animals/pig', 'animals/panda'] },
  pattern: { rounds: 5, kinds: ['AB'], pool: 'colors' },
  trace: { chars: ['A', 'B', 'C'], rounds: 3 },
  draw: { mode: 'free', shapes: ['star', 'heart', 'house', 'fish'] },
  choose: { auto: 'letter', letters: '', rounds: 6, options: 3 },
  shadow: { rounds: 6, options: 3 },
  riddle: { rounds: 5, options: 4, kinds: ['animals', 'fruits', 'objects'] },
  jigsaw: { cols: 2, rows: 2, pictures: 2, hint: true },
  shapes: { waves: 3, shapes: ['circle', 'square', 'triangle', 'rect', 'star', 'heart'] },
  road: { vehicle: 'car', lights: 2, speed: 12, gap: 24, yellow: false },
  viet: { mode: 'spell', words: ['ba', 'bà', 'mẹ', 'chó', 'nhà'], items: [], part: 'onset', rounds: 6, options: 3 },
};
const MATH_MODES = [
  ['equation', 'Phép tính (3 + 4 = ?)'], ['chain', 'Ba số liên tiếp (3 + 4 − 2 = ?)'], ['missing', 'Tìm số ẩn (kem − 3 = 4)'], ['symbol', 'Toán ký hiệu hình (bướm = 1…)'],
  ['compare', 'So sánh >, <, ='], ['sequence', 'Số còn thiếu trong dãy'], ['bond', 'Tách gộp bằng xúc xắc'], ['picture', 'Cộng bằng hình'],
];

type Manifest = { characters: { id: string; category: string; name: { vi: string }; files: Record<string, string> }[] };

function CharPicker({ value, onChange, multi, cats }: { value: string[]; onChange: (v: string[]) => void; multi: boolean; cats?: string[] }) {
  const [m, setM] = useState<Manifest | null>(null);
  const [cat, setCat] = useState(cats?.[0] || 'fruits');
  useEffect(() => { fetch('/kidplay/manifest.json').then((r) => r.json()).then(setM); }, []);
  const CATS: [string, string][] = [['fruits', 'Trái cây'], ['animals', 'Con vật'], ['objects', 'Đồ dùng'], ['heroes', 'Siêu nhân'], ['numbers', 'Số'], ['letters', 'Chữ']];
  const list = m?.characters.filter((c) => c.category === cat) || [];
  const toggle = (ref: string) => onChange(multi ? (value.includes(ref) ? value.filter((x) => x !== ref) : [...value, ref]) : [ref]);
  return (
    <div style={{ border: '2px solid var(--ink)', borderRadius: 14, padding: 10, background: '#fff' }}>
      <div className="chips" style={{ marginBottom: 8 }}>
        {CATS.filter(([k]) => !cats || cats.includes(k)).map(([k, n]) => <button type="button" key={k} className="chip" aria-pressed={cat === k} onClick={() => setCat(k)}>{n}</button>)}
        <span className="hint" style={{ alignSelf: 'center' }}>Đã chọn {value.length}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
        {list.map((c) => {
          const ref = `${c.category}/${c.id}`, on = value.includes(ref);
          return (
            <button type="button" key={ref} onClick={() => toggle(ref)} aria-pressed={on} title={c.name.vi}
              style={{ border: on ? '3px solid var(--tomato)' : '2px solid #E5E7EB', borderRadius: 12, background: on ? '#FEF3C7' : '#fff', padding: 2 }}>
              <img src={charUrl(ref)} alt={c.name.vi} style={{ width: '100%', aspectRatio: '1', display: 'block' }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

const Num = ({ label, value, onChange, min = 1, max = 100, step = 1 }: any) => (
  <label className="field" style={{ flex: '1 1 120px' }}><span className="lbl">{label}</span>
    <input type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))} />
  </label>
);
const Chips = ({ options, value, onChange, multi = false }: { options: [any, string][]; value: any; onChange: (v: any) => void; multi?: boolean }) => (
  <div className="chips">
    {options.map(([v, n]) => {
      const on = multi ? (value || []).includes(v) : value === v;
      return <button type="button" key={String(v)} className="chip" aria-pressed={on} onClick={() => onChange(multi ? (on ? value.filter((x: any) => x !== v) : [...(value || []), v]) : v)}>{n}</button>;
    })}
  </div>
);

type Kid = { id: string; name: string; avatar: string; age: number };

export default function GameEditor({ initial, startTemplate, kids, owner }: { initial: any | null; startTemplate?: string; kids: Kid[]; owner: boolean }) {
  const router = useRouter();
  const [template, setTemplate] = useState<string | null>(initial?.template || (startTemplate && DEFAULTS[startTemplate] ? startTemplate : null));
  const [title, setTitle] = useState(initial?.title || { vi: '', en: '' });
  const [kind, setKind] = useState(initial?.kind || 'game');
  const [subject, setSubject] = useState(initial?.subject || 'math');
  const [unit, setUnit] = useState(initial?.unit || { vi: '', en: '' });
  const [thumb, setThumb] = useState(initial?.thumb || 'animals/cat');
  const [childIds, setChildIds] = useState<string[]>(initial?.childIds || []);
  const [defaultAges, setDefaultAges] = useState<number[]>(initial?.defaultAges || []);
  const [config, setConfig] = useState<any>(initial?.config || (template ? DEFAULTS[template] : {}));
  const [json, setJson] = useState('');
  const [err, setErr] = useState('');
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => setJson(JSON.stringify(config, null, 2)), [config]);
  const set = (k: string, v: any) => setConfig((c: any) => ({ ...c, [k]: v }));
  const pickTemplate = (t: string) => {
    const tt = TEMPLATES.find((x) => x.id === t)!;
    setTemplate(t); setConfig(DEFAULTS[t]); setThumb(tt.thumb);
    setSubject(t === 'math' || t === 'count' ? 'math' : t === 'trace' ? 'writing' : t === 'draw' ? 'drawing' : t === 'choose' ? 'reading' : 'logic');
  };

  async function save() {
    setErr('');
    if (!title.vi.trim()) return setErr('Hãy đặt tên game (tiếng Việt).');
    if (template === 'choose' && Array.isArray(config.rounds)) {
      const bad = config.rounds.findIndex((r: any) => (r.options || []).length < 2 || !(r.options || []).some((o: any) => o.correct));
      if (!config.rounds.length) return setErr('Hãy thêm ít nhất một câu hỏi.');
      if (bad >= 0) return setErr(`Câu ${bad + 1} cần ít nhất 2 đáp án và 1 đáp án đúng.`);
    }
    if (template === 'trace' && !(config.chars || []).length) return setErr('Hãy gõ ít nhất một chữ để tô.');
    setSaving(true);
    const payload = { title, template, config, thumb, kind, subject, unit: kind === 'lesson' ? unit : null, childIds, defaultAges, hidden: !!initial?.hidden };
    const r = await fetch(initial ? `/api/admin/games/${initial.id}` : '/api/admin/games', { method: initial ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    setSaving(false);
    if (r.status === 401) { location.href = '/parent/login'; return; }
    if (!r.ok) return setErr('Chưa lưu được: kiểm tra lại các ô.');
    router.push('/parent/games'); router.refresh();
  }

  const previewGame = useMemo(() => ({ id: 'preview-' + Date.now(), title, template, config, thumb, kind, subject } as any), [preview]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!template) {
    return (
      <>
        <h1 style={{ fontSize: 36 }}>Tạo game mới · Bước 1: chọn mẫu</h1>
        <p className="hint" style={{ margin: 0 }}>Mỗi mẫu là một kiểu game đã lập trình sẵn. Bố mẹ chỉ cần đặt luật và chọn nhân vật, không phải viết code.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: 14 }}>
          {TEMPLATES.map((t) => (
            <button key={t.id} className="panel" onClick={() => pickTemplate(t.id)} style={{ textAlign: 'left', display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer' }}>
              <img src={charUrl(t.thumb, 'happy')} alt="" style={{ width: 80, height: 80, flex: 'none' }} />
              <span><h3 style={{ fontSize: 20 }}>{t.name}</h3><span className="hint" style={{ display: 'block' }}>{t.desc}</span><span style={{ fontSize: 13, fontWeight: 700 }}>{t.ages}</span></span>
            </button>
          ))}
        </div>
      </>
    );
  }

  const T = TEMPLATES.find((x) => x.id === template)!;
  return (
    <>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <Link href="/parent/games" className="abtn">← Thư viện</Link>
        <h1 style={{ fontSize: 34 }}>{initial ? 'Sửa' : 'Tạo'}: {T.name}</h1>
        {!initial && <button className="abtn" onClick={() => setTemplate(null)}>Đổi mẫu</button>}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <div className="panel" style={{ flex: '1 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <label className="field" style={{ flex: '1 1 220px' }}><span className="lbl">Tên game (tiếng Việt)</span><input value={title.vi} onChange={(e) => setTitle({ ...title, vi: e.target.value })} maxLength={80} /></label>
            <label className="field" style={{ flex: '1 1 220px' }}><span className="lbl">Tên tiếng Anh</span><input value={title.en} onChange={(e) => setTitle({ ...title, en: e.target.value })} maxLength={80} /></label>
          </div>
          <div className="row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div className="field"><span className="lbl">Nằm ở khu</span><Chips options={[['game', 'Chơi'], ['lesson', 'Học (bài học)']]} value={kind} onChange={setKind} /></div>
            <div className="field"><span className="lbl">Môn</span><Chips options={[['math', 'Số và Toán'], ['reading', 'Chữ và Đọc'], ['writing', 'Tập viết'], ['drawing', 'Vẽ'], ['logic', 'Tư duy'], ['riddle', 'Đố vui'], ['life', 'An toàn']]} value={subject} onChange={setSubject} /></div>
          </div>
          {kind === 'lesson' && (
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <label className="field" style={{ flex: '1 1 220px' }}><span className="lbl">Chủ đề (nhóm bài)</span><input value={unit.vi} onChange={(e) => setUnit({ ...unit, vi: e.target.value })} placeholder="Ví dụ: Phép cộng" /></label>
              <label className="field" style={{ flex: '1 1 220px' }}><span className="lbl">Chủ đề tiếng Anh</span><input value={unit.en} onChange={(e) => setUnit({ ...unit, en: e.target.value })} /></label>
            </div>
          )}
          <div className="field"><span className="lbl">Cài cho bé</span>
            {kids.length ? <Chips multi options={kids.map((k) => [k.id, `${k.name} (${k.age} tuổi)`])} value={childIds} onChange={setChildIds} /> : <span className="hint">Chưa có tài khoản bé. Lưu game rồi cài sau ở trang của bé.</span>}
          </div>
          {owner && initial?.builtIn && <div className="field"><span className="lbl">Tuổi mặc định (bé mới tạo ở các tuổi này sẽ có sẵn game)</span><Chips multi options={AGES.map((a) => [a, `${a} tuổi`])} value={defaultAges} onChange={setDefaultAges} /></div>}

          <hr style={{ border: 0, borderTop: '2px dashed #D6CFC4', width: '100%' }} />
          <h2 style={{ fontSize: 22 }}>Luật chơi</h2>

          {template === 'count' && <>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Num label="Ít nhất" value={config.min} onChange={(v: number) => set('min', v)} min={0} max={20} />
              <Num label="Nhiều nhất" value={config.max} onChange={(v: number) => set('max', v)} min={1} max={20} />
              <Num label="Số câu" value={config.rounds} onChange={(v: number) => set('rounds', v)} max={20} />
              <Num label="Số đáp án" value={config.options} onChange={(v: number) => set('options', v)} min={2} max={4} />
            </div>
            <div className="field"><span className="lbl">Nhân vật để đếm</span><CharPicker multi value={config.items || []} onChange={(v) => set('items', v)} /></div>
          </>}

          {template === 'math' && <>
            <label className="field"><span className="lbl">Dạng bài</span>
              <select value={config.mode} onChange={(e) => set('mode', e.target.value)}>{MATH_MODES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
            </label>
            <div className="field"><span className="lbl">Phạm vi số</span><Chips options={[[10, 'Trong 10'], [20, 'Trong 20'], [30, 'Trong 30'], [50, 'Trong 50'], [100, 'Trong 100'], [1000, 'Trong 1000']]} value={config.range} onChange={(v) => set('range', v)} /></div>
            {['equation', 'chain'].includes(config.mode) && <label className="row" style={{ gap: 8, fontWeight: 600 }}><input type="checkbox" checked={!!config.grow} onChange={(e) => setConfig({ ...config, grow: e.target.checked, from: config.from || 5 })} style={{ width: 20, height: 20 }} /> Số lớn dần trong bài (từ nhỏ đến phạm vi đã chọn)</label>}
            {(config.tables || []).length === 1 && (config.ops || []).some((o: string) => o === '×' || o === '÷') && <label className="row" style={{ gap: 8, fontWeight: 600 }}><input type="checkbox" checked={!!config.ordered} onChange={(e) => set('ordered', e.target.checked)} style={{ width: 20, height: 20 }} /> Đọc bảng theo thứ tự trước (× 1 đến × 10), rồi hỏi lẫn</label>}
            {['equation', 'missing', 'symbol', 'chain'].includes(config.mode) && (
              <div className="field"><span className="lbl">Phép tính</span>
                <Chips multi options={[['+', 'Cộng'], ['-', 'Trừ'], ['×', 'Nhân'], ['÷', 'Chia']]} value={config.ops} onChange={(v) => v.length && set('ops', v)} />
                <label className="row" style={{ gap: 8, fontWeight: 600 }}><input type="checkbox" checked={!!config.carry} onChange={(e) => set('carry', e.target.checked)} style={{ width: 20, height: 20 }} /> Cho phép có nhớ</label>
              </div>
            )}
            {(config.ops || []).some((o: string) => o === '×' || o === '÷') && <div className="field"><span className="lbl">Bảng nhân/chia</span><Chips multi options={[2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, String(n)])} value={config.tables} onChange={(v) => set('tables', v)} /></div>}
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Num label="Số câu" value={config.rounds} onChange={(v: number) => set('rounds', v)} max={30} />
              <Num label="Hẹn giờ (giây, 0 = không)" value={config.timer || 0} onChange={(v: number) => set('timer', v)} min={0} max={600} step={10} />
            </div>
            {['missing', 'symbol', 'compare', 'picture'].includes(config.mode) && <div className="field"><span className="lbl">Nhân vật làm hình {config.mode === 'symbol' ? '(chọn 3)' : ''}</span><CharPicker multi value={config.icons || []} onChange={(v) => set('icons', v)} /></div>}
          </>}

          {template === 'memory' && <>
            <Num label="Số cặp thẻ" value={config.pairs} onChange={(v: number) => set('pairs', v)} min={2} max={10} />
            <div className="field"><span className="lbl">Nhân vật trên thẻ (chọn ít nhất bằng số cặp)</span><CharPicker multi value={config.pool || []} onChange={(v) => set('pool', v)} /></div>
          </>}

          {template === 'pattern' && <>
            <Num label="Số câu" value={config.rounds} onChange={(v: number) => set('rounds', v)} max={20} />
            <div className="field"><span className="lbl">Kiểu quy luật</span><Chips multi options={[['AB', 'A B A B'], ['AAB', 'A A B'], ['ABB', 'A B B'], ['ABC', 'A B C']]} value={config.kinds} onChange={(v) => v.length && set('kinds', v)} /></div>
            <div className="field"><span className="lbl">Dùng</span><Chips options={[['colors', 'Màu sắc'], ['chars', 'Nhân vật']]} value={config.pool === 'colors' ? 'colors' : 'chars'} onChange={(v) => set('pool', v === 'colors' ? 'colors' : ['fruits/apple', 'fruits/orange', 'fruits/grape'])} /></div>
            {Array.isArray(config.pool) && <CharPicker multi value={config.pool} onChange={(v) => set('pool', v)} />}
          </>}

          {template === 'trace' && <>
            <label className="field"><span className="lbl">Chữ, số hoặc từ cần tô (cách nhau bằng dấu cách)</span>
              <input value={(config.chars || []).join(' ')} onChange={(e) => set('chars', e.target.value.split(/\s+/).filter(Boolean).slice(0, 20))} placeholder="A Ă Â mẹ bà 1 2 3" />
            </label>
            <Num label="Số lượt" value={config.rounds} onChange={(v: number) => set('rounds', v)} max={20} />
          </>}

          {template === 'draw' && <>
            <div className="field"><span className="lbl">Kiểu vẽ</span><Chips options={[['free', 'Vẽ tự do'], ['symmetry', 'Vẽ đối xứng'], ['dots', 'Nối chấm']]} value={config.mode} onChange={(v) => set('mode', v)} /></div>
            {config.mode === 'dots' && <div className="field"><span className="lbl">Hình nối chấm</span><Chips multi options={[['star', 'Ngôi sao'], ['heart', 'Trái tim'], ['house', 'Ngôi nhà'], ['fish', 'Con cá']]} value={config.shapes} onChange={(v) => v.length && set('shapes', v)} /></div>}
          </>}

          {template === 'shadow' && <div className="row" style={{ flexWrap: 'wrap' }}>
            <Num label="Số câu" value={config.rounds} onChange={(v: number) => set('rounds', v)} min={3} max={12} />
            <Num label="Số bóng để chọn" value={config.options} onChange={(v: number) => set('options', v)} min={2} max={4} />
          </div>}
          {template === 'riddle' && <>
            <div className="field"><span className="lbl">Câu đố về</span><Chips multi options={[['animals', 'Con vật'], ['fruits', 'Trái cây'], ['objects', 'Đồ vật']]} value={config.kinds || ['animals', 'fruits', 'objects']} onChange={(v) => v.length && set('kinds', v)} /></div>
            <Num label="Số câu đố" value={config.rounds} onChange={(v: number) => set('rounds', v)} min={3} max={12} />
          </>}
          {template === 'jigsaw' && <div className="row" style={{ flexWrap: 'wrap' }}>
            <Num label="Số cột" value={config.cols} onChange={(v: number) => set('cols', v)} min={2} max={6} />
            <Num label="Số hàng" value={config.rows} onChange={(v: number) => set('rows', v)} min={2} max={5} />
            <Num label="Số bức tranh" value={config.pictures} onChange={(v: number) => set('pictures', v)} min={1} max={4} />
          </div>}
          {template === 'shapes' && <Num label="Số lượt (mỗi lượt 3 hình)" value={config.waves} onChange={(v: number) => set('waves', v)} min={1} max={8} />}
          {template === 'road' && <>
            <div className="field"><span className="lbl">Phương tiện</span><Chips options={[['bike', 'Xe đạp'], ['car', 'Ô tô']]} value={config.vehicle} onChange={(v) => set('vehicle', v)} /></div>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Num label="Số đèn giao thông" value={config.lights} onChange={(v: number) => set('lights', v)} min={1} max={8} />
              <Num label="Tốc độ" value={config.speed} onChange={(v: number) => set('speed', v)} min={5} max={24} />
            </div>
          </>}
          {template === 'choose' && <ChooseEditor config={config} setConfig={setConfig} />}

          {template === 'viet' && <>
            <div className="field"><span className="lbl">Dạng bài</span><Chips options={[['part', 'Tìm âm đầu / vần'], ['tone', 'Dấu thanh'], ['blend', 'Ghép âm'], ['spell', 'Đánh vần']]} value={config.mode} onChange={(v) => set('mode', v)} /></div>
            <label className="field"><span className="lbl">Các tiếng trong bài (cách nhau bằng dấu cách)</span>
              <input value={(config.words || []).join(' ')} onChange={(e) => set('words', e.target.value.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 80))} placeholder="chó nhà thỏ biển chuột" />
            </label>
            {config.mode === 'part' && <>
              <div className="field"><span className="lbl">Hỏi</span><Chips options={[['onset', 'Âm đầu (ch, tr, ngh…)'], ['rime', 'Vần (an, iên, ương…)']]} value={config.part || 'onset'} onChange={(v) => set('part', v)} /></div>
              <label className="field"><span className="lbl">Âm / vần cần học (để trống = mọi âm trong các tiếng)</span>
                <input value={(config.items || []).join(' ')} onChange={(e) => set('items', e.target.value.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 30))} placeholder="ch tr th" />
              </label>
            </>}
            {config.mode === 'tone' && <div className="field"><span className="lbl">Các dấu trong bài</span><Chips multi options={[['ngang', 'Không dấu'], ['huyền', 'Huyền'], ['sắc', 'Sắc'], ['hỏi', 'Hỏi'], ['ngã', 'Ngã'], ['nặng', 'Nặng']]} value={config.tones || ['ngang', 'huyền', 'sắc', 'hỏi', 'ngã', 'nặng']} onChange={(v) => v.length > 1 && set('tones', v)} /></div>}
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <Num label="Số câu" value={config.rounds} onChange={(v: number) => set('rounds', v)} max={20} />
              <Num label="Số đáp án" value={config.options} onChange={(v: number) => set('options', v)} min={2} max={4} />
            </div>
          </>}

          <details>
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Nâng cao: sửa cấu hình JSON</summary>
            <div className="field" style={{ marginTop: 8 }}>
              <textarea value={json} onChange={(e) => setJson(e.target.value)} aria-label="Cấu hình JSON" />
              <button type="button" className="abtn" onClick={() => { try { setConfig(JSON.parse(json)); setErr(''); } catch { setErr('JSON chưa đúng cú pháp.'); } }}>Áp dụng JSON</button>
            </div>
          </details>
        </div>

        <div style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="panel">
            <h2 style={{ fontSize: 20, marginBottom: 8 }}>Ảnh đại diện game</h2>
            <div className="row"><img src={charUrl(thumb, 'happy')} alt="" style={{ width: 96, height: 96 }} /><span className="hint">Chọn nhân vật hiện trên thẻ game.</span></div>
            <div style={{ marginTop: 8 }}><CharPicker multi={false} value={[thumb]} onChange={(v) => setThumb(v[0])} /></div>
          </div>
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="abtn" onClick={() => setPreview(true)}>Chơi thử</button>
            <button className="abtn red" onClick={save} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu game'}</button>
            {err && <p className="err" role="alert" style={{ margin: 0 }}>{err}</p>}
          </div>
        </div>
      </div>

      {preview && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 60 }}>
          <GameHost game={previewGame} lang="vi" mascot="animals/cat" stars={0} say={(t) => speak(t, 'vi')}
            onDone={(r) => { alert(`Xong! Đúng ${r.correct}/${r.total}, ${r.stars} sao.`); setPreview(false); }} onExit={() => setPreview(false)} />
        </div>
      )}
    </>
  );
}

function ChooseEditor({ config, setConfig }: { config: any; setConfig: (c: any) => void }) {
  const custom = Array.isArray(config.rounds);
  const rounds: any[] = custom ? config.rounds : [];
  const setRounds = (r: any[]) => setConfig({ ...config, rounds: r });
  return (
    <>
      <div className="field"><span className="lbl">Kiểu câu hỏi</span>
        <Chips options={[['letter', 'Tìm chữ cái'], ['number', 'Tìm số'], ['custom', 'Tự viết câu hỏi']]} value={custom ? 'custom' : config.auto}
          onChange={(v) => setConfig(v === 'custom'
            ? { rounds: [{ prompt: { vi: 'Đâu là con mèo?', en: 'Which one is the cat?' }, options: [{ char: 'animals/cat', correct: true }, { char: 'animals/dog' }, { char: 'animals/pig' }] }] }
            : { auto: v, letters: '', max: 10, rounds: 6, options: 3 })} />
      </div>
      {!custom && config.auto === 'letter' && <label className="field"><span className="lbl">Chỉ dùng các chữ (để trống = cả bảng chữ cái)</span><input value={config.letters || ''} onChange={(e) => setConfig({ ...config, letters: e.target.value.toUpperCase().replace(/\s/g, '') })} placeholder="AĂÂBC" /></label>}
      {!custom && config.auto === 'number' && <Num label="Số lớn nhất" value={config.max || 10} onChange={(v: number) => setConfig({ ...config, max: v })} max={9} />}
      {!custom && <div className="row" style={{ flexWrap: 'wrap' }}><Num label="Số câu" value={config.rounds || 6} onChange={(v: number) => setConfig({ ...config, rounds: v })} max={20} /><Num label="Số đáp án" value={config.options || 3} onChange={(v: number) => setConfig({ ...config, options: v })} min={2} max={4} /></div>}
      {custom && rounds.map((r, i) => (
        <div key={i} style={{ border: '2px solid var(--ink)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><b>Câu {i + 1}</b><button type="button" className="abtn danger" style={{ minHeight: 32 }} onClick={() => setRounds(rounds.filter((_, k) => k !== i))}>Xóa câu</button></div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <label className="field" style={{ flex: '1 1 200px' }}><span className="lbl">Câu hỏi (Việt)</span><input value={r.prompt?.vi || ''} onChange={(e) => setRounds(rounds.map((x, k) => (k === i ? { ...x, prompt: { ...x.prompt, vi: e.target.value } } : x)))} /></label>
            <label className="field" style={{ flex: '1 1 200px' }}><span className="lbl">Câu hỏi (Anh)</span><input value={r.prompt?.en || ''} onChange={(e) => setRounds(rounds.map((x, k) => (k === i ? { ...x, prompt: { ...x.prompt, en: e.target.value } } : x)))} /></label>
          </div>
          <span className="lbl">Đáp án: chọn nhân vật (bấm lại để bỏ), rồi đánh dấu đáp án đúng</span>
          <CharPicker multi value={(r.options || []).map((o: any) => o.char)} onChange={(v) => setRounds(rounds.map((x, k) => (k === i ? { ...x, options: v.slice(0, 4).map((c) => ({ char: c, correct: (x.options || []).find((o: any) => o.char === c)?.correct || false })) } : x)))} />
          <div className="chips">
            {(r.options || []).map((o: any, oi: number) => (
              <button type="button" key={oi} className="chip" aria-pressed={!!o.correct} onClick={() => setRounds(rounds.map((x, k) => (k === i ? { ...x, options: x.options.map((y: any, yi: number) => ({ ...y, correct: yi === oi })) } : x)))}>
                <img src={charUrl(o.char)} alt="" style={{ width: 26, height: 26, verticalAlign: 'middle' }} /> {o.correct ? 'Đúng' : 'Đặt là đúng'}
              </button>
            ))}
          </div>
        </div>
      ))}
      {custom && <button type="button" className="abtn" onClick={() => setRounds([...rounds, { prompt: { vi: '', en: '' }, options: [] }])}>+ Thêm câu</button>}
    </>
  );
}
