export type Difficulty = 'easy' | 'normal' | 'hard';
export type Status = 'playing' | 'won' | 'lost';

export interface Game {
  word: string;
  guessed: string[];
  revealedByHint: string[];
  maxMisses: number;
  hintsLeft: number;
}

export const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');

export const DIFFICULTY: Record<Difficulty, { label: string; lives: number; hints: number; min: number; max: number }> = {
  easy: { label: 'Easy', lives: 8, hints: 3, min: 3, max: 6 },
  normal: { label: 'Normal', lives: 6, hints: 2, min: 5, max: 9 },
  hard: { label: 'Hard', lives: 5, hints: 1, min: 8, max: 40 },
};

export const isLetter = (ch: string) => ch >= 'a' && ch <= 'z';

export function normalizeWord(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Returns an error message, or null when the word can be played. */
export function validateSecret(raw: string): string | null {
  const w = normalizeWord(raw);
  if (!w) return 'Type a word first.';
  if (/[^a-z \-']/.test(w)) return 'Use letters A to Z only. Spaces, hyphens and apostrophes are fine.';
  const letters = [...w].filter(isLetter).length;
  if (letters < 2) return 'Use at least 2 letters.';
  if (w.length > 30) return 'Keep it to 30 characters or fewer.';
  return null;
}

export const letterCount = (word: string) => [...word].filter(isLetter).length;

export function newGame(word: string, difficulty: Difficulty): Game {
  const d = DIFFICULTY[difficulty];
  return { word: normalizeWord(word), guessed: [], revealedByHint: [], maxMisses: d.lives, hintsLeft: d.hints };
}

export const misses = (g: Game) => g.guessed.filter((l) => !g.word.includes(l));

/** Hints cost a life, so they count as misses for the drawing and the lives left. */
export const missCount = (g: Game) => misses(g).length + g.revealedByHint.length;

export const livesLeft = (g: Game) => Math.max(0, g.maxMisses - missCount(g));

export function isRevealed(g: Game, ch: string) {
  return !isLetter(ch) || g.guessed.includes(ch) || g.revealedByHint.includes(ch);
}

export function status(g: Game): Status {
  if ([...g.word].every((ch) => isRevealed(g, ch))) return 'won';
  if (missCount(g) >= g.maxMisses) return 'lost';
  return 'playing';
}

export function guess(g: Game, raw: string): Game {
  const l = raw.toLowerCase();
  if (l.length !== 1 || !isLetter(l) || status(g) !== 'playing') return g;
  if (g.guessed.includes(l) || g.revealedByHint.includes(l)) return g;
  return { ...g, guessed: [...g.guessed, l] };
}

export function canHint(g: Game) {
  return status(g) === 'playing' && g.hintsLeft > 0 && livesLeft(g) > 1;
}

/** Reveals one hidden letter (the rarest first, so a hint feels useful). `rand` picks among ties. */
export function hint(g: Game, rand: () => number = Math.random): Game {
  if (!canHint(g)) return g;
  const hidden = [...new Set([...g.word].filter((ch) => !isRevealed(g, ch)))];
  if (!hidden.length) return g;
  const count = (ch: string) => [...g.word].filter((c) => c === ch).length;
  const fewest = Math.min(...hidden.map(count));
  const pool = hidden.filter((ch) => count(ch) === fewest);
  const pick = pool[Math.floor(rand() * pool.length) % pool.length];
  return { ...g, revealedByHint: [...g.revealedByHint, pick], hintsLeft: g.hintsLeft - 1 };
}

export function maskedWord(g: Game, revealAll = false): (string | null)[] {
  return [...g.word].map((ch) => (revealAll || isRevealed(g, ch) ? ch : null));
}

export function keyState(g: Game, l: string): 'hit' | 'miss' | 'hint' | 'idle' {
  if (g.revealedByHint.includes(l)) return 'hint';
  if (!g.guessed.includes(l)) return 'idle';
  return g.word.includes(l) ? 'hit' : 'miss';
}

/** Number of figure parts to show, scaling any number of lives onto a fixed-part drawing. */
export function partsShown(missCountValue: number, maxMisses: number, totalParts: number) {
  if (missCountValue <= 0) return 0;
  if (missCountValue >= maxMisses) return totalParts;
  return Math.min(totalParts - 1, Math.round((missCountValue * totalParts) / maxMisses));
}
