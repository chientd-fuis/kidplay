import type { Bi, Lang } from '@/lib/client/kid';

export interface GameInfo {
  id: string;
  title: Bi;
  template: 'count' | 'math' | 'memory' | 'pattern' | 'trace' | 'draw' | 'choose' | 'viet' | 'shadow' | 'riddle' | 'jigsaw' | 'shapes' | 'road';
  config: Record<string, any>;
  thumb: string;
  kind: 'game' | 'lesson';
  subject: string;
  unit?: Bi | null;
  parentMade?: boolean;
}

export interface Bundle {
  child: { id: string; name: string; age: number; avatar: string };
  settings: { dailyLimitMinutes: number; learnFirst: boolean; from: string; to: string; lang: Lang };
  now: string;
  usedSeconds: number;
  starsToday: number;
  lessonsDoneToday: number;
  games: GameInfo[];
  lessons: GameInfo[];
  progress: Record<string, { stars: number; done: boolean; level?: number }>;
}

export interface Result { stars: number; correct: number; total: number }

// What every game template receives.
export interface GameProps {
  game: GameInfo;
  lang: Lang;
  mascot: string;
  onDone: (r: Result) => void;
  onProgress: (done: number, total: number) => void;
  say: (text: string) => void;
  // Shows the instruction at the top and reads it aloud; the speaker button repeats it.
  setPrompt: (text: string, speech?: string) => void; // speech: what to read aloud when it differs from the text
}
