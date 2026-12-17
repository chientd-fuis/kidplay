import type { ComponentType } from 'react';
import type { GameProps } from '../types';
import CountGame from './CountGame';
import MathGame from './MathGame';
import MemoryGame from './MemoryGame';
import PatternGame from './PatternGame';
import TraceGame from './TraceGame';
import DrawGame from './DrawGame';
import ChooseGame from './ChooseGame';
import VietGame from './VietGame';

// One component per template. A new template = one file here + one form in the parent area.
export const GAMES: Record<string, ComponentType<GameProps>> = {
  count: CountGame,
  math: MathGame,
  memory: MemoryGame,
  pattern: PatternGame,
  trace: TraceGame,
  draw: DrawGame,
  choose: ChooseGame,
  viet: VietGame,
};
