import type { Difficulty, Game } from './game/engine';
import { parseStats, record, type Result, type Stats } from './game/stats';
import type { FigureKind } from './components/Figure';

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode or full storage: the game still works, it just forgets */
  }
};

export interface Settings {
  category: string;
  difficulty: Difficulty;
  figure: FigureKind;
}

const DEFAULTS: Settings = { category: 'mix', difficulty: 'normal', figure: 'classic' };

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(read('hm-settings') ?? '{}') };
  } catch {
    return DEFAULTS;
  }
}
export const saveSettings = (s: Settings) => write('hm-settings', JSON.stringify(s));

export const loadStats = (): Stats => parseStats(read('hm-stats'));
export function saveResult(r: Result): Stats {
  const next = record(loadStats(), r);
  write('hm-stats', JSON.stringify(next));
  return next;
}

export function loadDaily(key: string): Game | null {
  try {
    const v = JSON.parse(read(`hm-daily-${key}`) ?? 'null');
    return v && typeof v.word === 'string' && Array.isArray(v.guessed) && Array.isArray(v.revealedByHint) && typeof v.maxMisses === 'number' ? v : null;
  } catch {
    return null;
  }
}
export function saveDaily(key: string, g: Game) {
  write(`hm-daily-${key}`, JSON.stringify(g));
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('hm-daily-') && k !== `hm-daily-${key}`) localStorage.removeItem(k);
  } catch {
    /* ignore */
  }
}

export function loadRecent(): string[] {
  try {
    const v = JSON.parse(read('hm-recent') ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export const pushRecent = (w: string) => write('hm-recent', JSON.stringify([w, ...loadRecent().filter((x) => x !== w)].slice(0, 40)));
