// A cheerful loading screen: a smiling sun, drifting clouds, three friends hopping in turn and
// bouncing letters. Pure CSS (no hooks), so it shows at once, also from a server loading.tsx.
// With `pct`, a progress bar appears and the child's own character walks along it.

const FRIENDS = ['animals/cat', 'animals/bunny', 'animals/chick'];
const img = (ref: string, expr = 'happy') => `/kidplay/2d/${ref}_${expr}.svg`;

export default function CuteLoader({ text = 'Đợi xíu nha…', pct, char, upright = true, bg, inline = false }: {
  text?: string; pct?: number; char?: string; upright?: boolean; bg?: string; inline?: boolean;
}) {
  const friends = char ? [FRIENDS[0], char, FRIENDS[2]].filter((c, i, a) => a.indexOf(c) === i) : FRIENDS;
  return (
    <div className={(inline ? 'cl cl-inline' : 'kid cl') + (upright && !inline ? ' upright' : '')} style={bg ? { background: bg } : undefined}
      role="status" aria-live="polite" aria-label={text}>
      {!inline && (
        <>
          <div className="cl-sun" aria-hidden><i /><b><span className="cl-eye" /><span className="cl-eye" /><span className="cl-mouth" /></b></div>
          <div className="cl-cloud c1" aria-hidden /><div className="cl-cloud c2" aria-hidden />
          <div className="cl-hill h1" aria-hidden /><div className="cl-hill h2" aria-hidden />
        </>
      )}
      <div className="cl-body">
        <div className="cl-hop" aria-hidden>
          {friends.map((c, i) => (
            <div key={c} className="cl-friend" style={{ animationDelay: `${i * 0.18}s` }}>
              <img src={img(c, i === 1 ? 'happy' : 'smile')} alt="" draggable={false} style={{ animationDelay: `${i * 0.18}s` }} />
              <span className="cl-shadow" style={{ animationDelay: `${i * 0.18}s` }} />
            </div>
          ))}
        </div>
        <p className="cl-text" aria-hidden>
          {[...text].map((ch, i) => <span key={i} style={{ animationDelay: `${i * 0.07}s` }}>{ch === ' ' ? ' ' : ch}</span>)}
        </p>
        {pct == null ? (
          <div className="cl-dots" aria-hidden><i /><i /><i /></div>
        ) : (
          <div className="cl-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="cl-fill" style={{ width: `${pct}%` }} />
            <img className="cl-walker" src={img(char || FRIENDS[0], 'happy')} alt="" style={{ left: `${pct}%` }} />
            <span className="cl-pct">{pct}%</span>
          </div>
        )}
      </div>
    </div>
  );
}
