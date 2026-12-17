'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Icon, { Star } from '@/components/Icon';
import { bi, Lang, sfx } from '@/lib/client/kid';
import { GAMES } from './games';
import type { GameInfo, Result } from './types';

export default function GameHost({ game, level = 0, lang, mascot, stars, say, onDone, onExit }: {
  game: GameInfo; level?: number; lang: Lang; mascot: string; stars: number; say: (t: string) => void; onDone: (r: Result) => void; onExit: () => void;
}) {
  const [prog, setProg] = useState({ done: 0, total: 1 });
  const [prompt, setP] = useState('');
  const last = useRef('');
  const Game = GAMES[game.template];
  const spoken = useRef('');
  const setPrompt = useCallback((t: string, s?: string) => {
    setP(t);
    spoken.current = s || t;
    if (t && t !== last.current) say(spoken.current);
    last.current = t;
  }, [say]);
  const onProgress = useCallback((done: number, total: number) => setProg({ done, total }), []);
  const done = useCallback((r: Result) => { sfx.win(); onDone(r); }, [onDone]);
  useEffect(() => () => { if (typeof window !== 'undefined') window.speechSynthesis?.cancel(); }, []);

  return (
    <div className="kid" style={{ background: '#FEF3C7' }}>
      <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '17%', background: '#86EFAC', borderTop: '5px solid var(--ink)' }} />
      <div className="kid-page">
        <div className="row">
          <button className="btn round" aria-label="Thoát" onClick={onExit}><Icon name="close" /></button>
          <div className="bar grow" role="progressbar" aria-valuemin={0} aria-valuemax={prog.total} aria-valuenow={prog.done}>
            <i style={{ width: Math.round((prog.done / Math.max(1, prog.total)) * 100) + '%' }} />
          </div>
          {level > 0 && <span className="pill" style={{ background: 'var(--blue)', color: '#fff' }}>{lang === 'vi' ? 'Màn' : 'Level'} {level}</span>}
          <span className="pill"><Star size={26} /> {stars}</span>
        </div>
        <div className="row" style={{ justifyContent: 'center', minHeight: 60 }}>
          <button className="btn round sun" aria-label="Nghe lại" onClick={() => say((prompt && spoken.current) || bi(game.title, lang))}><Icon name="sound" /></button>
          <h1 style={{ fontSize: 'clamp(26px, 5cqh, 44px)', textAlign: 'center' }}>{prompt || bi(game.title, lang)}</h1>
        </div>
        <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
          {Game ? <Game key={game.id} game={game} lang={lang} mascot={mascot} onDone={done} onProgress={onProgress} say={say} setPrompt={setPrompt} /> : <p>Unknown game</p>}
        </div>
      </div>
    </div>
  );
}
