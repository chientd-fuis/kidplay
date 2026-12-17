'use client';
import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Mascot from '@/components/Mascot';
import Icon, { Star } from '@/components/Icon';
import { bi, Lang, tr } from '@/lib/client/kid';
import type { GameInfo, Result } from './types';

const Reward3D = dynamic(() => import('./Reward3D'), { ssr: false });

export default function Reward({ lang, game, result, onAgain, onHome, onNext, say }: {
  lang: Lang; game: GameInfo; result: Result; onAgain: () => void; onHome: () => void; onNext: (() => void) | null; say: (t: string) => void;
}) {
  const [no3d, setNo3d] = useState(false);
  const fail = useCallback(() => setNo3d(true), []);
  const title = result.stars >= 2 ? tr('great', lang) : tr('goodTry', lang);
  useEffect(() => { say(title + '. ' + (result.total ? tr('score', lang, { a: result.correct, b: result.total }) : '')); }, [say, title, result, lang]);

  return (
    <div className="kid" style={{ background: 'var(--sun)' }}>
      <div aria-hidden style={{ position: 'absolute', left: '50%', top: '48%', width: '160vmax', height: '160vmax', marginLeft: '-80vmax', marginTop: '-80vmax', borderRadius: '50%',
        background: 'repeating-conic-gradient(#FFE58A 0deg 12deg, #FFD84D 12deg 24deg)', animation: 'spin 40s linear infinite' }} />
      <div className="kid-page" style={{ alignItems: 'center', textAlign: 'center' }}>
        <h1 className="pop" style={{ fontSize: 'clamp(52px, 11cqh, 92px)', color: '#fff', WebkitTextStroke: '4px var(--ink)', paintOrder: 'stroke', textShadow: '0 7px 0 var(--ink)', position: 'relative' }}>{title}</h1>
        <p style={{ margin: 0, position: 'relative', fontSize: 22, fontWeight: 800, background: '#fff', border: '3px solid var(--ink)', borderRadius: 999, padding: '2px 20px' }}>
          {bi(game.title, lang)}{result.total ? ' · ' + tr('score', lang, { a: result.correct, b: result.total }) : ''}
        </p>
        <div className="row pop" style={{ alignItems: 'flex-end', gap: 4, position: 'relative' }}>
          <Star size={80} filled={result.stars >= 1} />
          <span style={{ marginBottom: 16 }}><Star size={110} filled={result.stars >= 2} /></span>
          <Star size={80} filled={result.stars >= 3} />
        </div>
        <div style={{ flex: 1, minHeight: 0, width: 'min(520px, 90cqw)', position: 'relative', display: 'flex', justifyContent: 'center' }}>
          {no3d ? <Mascot char={game.thumb} expr="happy" anim="cheer" size="100%" /> : <Reward3D char={game.thumb} onFail={fail} />}
        </div>
        <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', position: 'relative' }}>
          <button className="btn" onClick={onAgain}><Icon name="replay" /> {tr('again', lang)}</button>
          <button className="btn" onClick={onHome}><Icon name="home" /> {tr('home', lang)}</button>
          {onNext && <button className="btn go" onClick={onNext}>{tr('next', lang)} <Icon name="next" /></button>}
        </div>
      </div>
    </div>
  );
}
