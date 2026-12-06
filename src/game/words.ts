import data from '../data/words.json';
import { DIFFICULTY, letterCount, type Difficulty } from './engine';

export interface Category {
  id: string;
  name: string;
  words: string[];
}

export const CATEGORIES: Category[] = data.categories;

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export function wordsFor(categoryId: string, difficulty: Difficulty): string[] {
  const { min, max } = DIFFICULTY[difficulty];
  const all = categoryById(categoryId).words;
  const fit = all.filter((w) => letterCount(w) >= min && letterCount(w) <= max);
  return fit.length ? fit : all;
}

/** Picks a word, avoiding recently played ones while any are left. */
export function pickWord(categoryId: string, difficulty: Difficulty, recent: string[] = [], rand: () => number = Math.random) {
  const pool = wordsFor(categoryId, difficulty);
  const fresh = pool.filter((w) => !recent.includes(w));
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(rand() * from.length) % from.length];
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dateKey(d: Date = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const dayNumber = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
};

/** Every daily word in a fixed shuffled order; same list in every browser. */
const DAILY_POOL: { word: string; categoryId: string }[] = (() => {
  const pool = CATEGORIES.flatMap((c) =>
    c.words.filter((w) => letterCount(w) >= 5 && letterCount(w) <= 10).map((word) => ({ word, categoryId: c.id })),
  );
  const rand = mulberry32(20211);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
})();

export function dailyWord(key: string = dateKey()) {
  const n = DAILY_POOL.length;
  return DAILY_POOL[((dayNumber(key) % n) + n) % n];
}

export const daysBetween = (a: string, b: string) => dayNumber(b) - dayNumber(a);
