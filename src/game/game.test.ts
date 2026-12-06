import { describe, expect, it } from 'vitest';
import {
  canHint, guess, hint, keyState, livesLeft, maskedWord, missCount, newGame, partsShown, status, validateSecret, type Game,
} from './engine';
import { CATEGORIES, dailyWord, dateKey, pickWord, wordsFor } from './words';
import { emptyStats, liveDailyStreak, parseStats, record, winRate } from './stats';
import { shareText } from './share';

const play = (g: Game, letters: string) => [...letters].reduce(guess, g);

describe('engine', () => {
  it('reveals all copies of a correct letter', () => {
    const g = play(newGame('banana', 'normal'), 'a');
    expect(maskedWord(g)).toEqual([null, 'a', null, 'a', null, 'a']);
    expect(missCount(g)).toBe(0);
  });

  it('counts misses and ignores repeats and non letters', () => {
    const g = play(newGame('cat', 'normal'), 'zzx1 ');
    expect(g.guessed).toEqual(['z', 'x']);
    expect(missCount(g)).toBe(2);
    expect(livesLeft(g)).toBe(4);
  });

  it('accepts upper case input', () => {
    expect(guess(newGame('cat', 'normal'), 'C').guessed).toEqual(['c']);
  });

  it('wins when every letter is found and spaces are free', () => {
    const g = play(newGame('Sea Horse', 'normal'), 'seahor');
    expect(status(g)).toBe('won');
  });

  it('treats hyphens and apostrophes as already shown', () => {
    expect(maskedWord(newGame("x-ray's", 'easy'))).toEqual([null, '-', null, null, null, "'", null]);
  });

  it('loses at the miss limit and then ignores input', () => {
    let g = play(newGame('cat', 'hard'), 'bdefg');
    expect(status(g)).toBe('lost');
    g = guess(g, 'c');
    expect(g.guessed).not.toContain('c');
  });

  it('lives depend on difficulty', () => {
    expect(newGame('cat', 'easy').maxMisses).toBe(8);
    expect(newGame('cat', 'normal').maxMisses).toBe(6);
    expect(newGame('cat', 'hard').maxMisses).toBe(5);
  });

  it('hint reveals the rarest hidden letter and costs a life', () => {
    const g = hint(newGame('banana', 'normal'), () => 0);
    expect(g.revealedByHint).toEqual(['b']);
    expect(livesLeft(g)).toBe(5);
    expect(g.hintsLeft).toBe(1);
    expect(keyState(g, 'b')).toBe('hint');
  });

  it('hint is not allowed on the last life or with none left', () => {
    let g = play(newGame('banana', 'hard'), 'xyzq');
    expect(livesLeft(g)).toBe(1);
    expect(canHint(g)).toBe(false);
    expect(hint(g)).toBe(g);
    g = hint(newGame('banana', 'hard'));
    expect(canHint(g)).toBe(false);
  });

  it('a hinted letter cannot be guessed again', () => {
    const g = hint(newGame('banana', 'normal'), () => 0);
    expect(guess(g, 'b')).toBe(g);
  });

  it('a hint can finish the word', () => {
    const g = hint(play(newGame('aab', 'normal'), 'a'));
    expect(status(g)).toBe('won');
  });

  it('scales misses onto the drawing', () => {
    expect(partsShown(0, 6, 8)).toBe(0);
    expect(partsShown(6, 6, 8)).toBe(8);
    expect(partsShown(5, 6, 8)).toBe(7);
    expect(partsShown(1, 8, 8)).toBe(1);
    for (let m = 1; m < 5; m++) expect(partsShown(m, 5, 8)).toBeGreaterThan(partsShown(m - 1, 5, 8));
  });

  it('validates a friend secret word', () => {
    expect(validateSecret('')).toMatch(/Type a word/);
    expect(validateSecret('a')).toMatch(/at least 2/);
    expect(validateSecret('héllo')).toMatch(/A to Z/);
    expect(validateSecret('abc123')).toMatch(/A to Z/);
    expect(validateSecret('x'.repeat(31))).toMatch(/30/);
    expect(validateSecret('  Ice   Cream ')).toBeNull();
    expect(newGame('  Ice   Cream ', 'normal').word).toBe('ice cream');
  });
});

describe('words', () => {
  it('every word uses only letters, spaces, hyphens or apostrophes', () => {
    for (const c of CATEGORIES) {
      expect(c.words.length).toBeGreaterThan(20);
      for (const w of c.words) expect(w).toMatch(/^[a-z][a-z '-]*[a-z]$/);
    }
  });

  it('every category has words for every difficulty', () => {
    for (const c of CATEGORIES) for (const d of ['easy', 'normal', 'hard'] as const) expect(wordsFor(c.id, d).length).toBeGreaterThan(3);
  });

  it('pickWord avoids recent words when it can', () => {
    const pool = wordsFor('animals', 'easy');
    const recent = pool.slice(1);
    expect(pickWord('animals', 'easy', recent)).toBe(pool[0]);
  });

  it('daily word is the same for the same date and changes the next day', () => {
    expect(dailyWord('2026-12-05')).toEqual(dailyWord('2026-12-05'));
    expect(dailyWord('2026-12-05').word).not.toBe(dailyWord('2026-12-06').word);
  });

  it('daily words do not repeat within a month', () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 31; d++) seen.add(dailyWord(`2027-01-${String(d).padStart(2, '0')}`).word);
    expect(seen.size).toBe(31);
  });

  it('dateKey uses the local calendar date', () => {
    expect(dateKey(new Date(2026, 0, 9, 23, 30))).toBe('2026-01-09');
  });
});

describe('stats', () => {
  it('tracks wins, streaks and the miss spread', () => {
    let s = emptyStats();
    s = record(s, { won: true, missCount: 2 });
    s = record(s, { won: true, missCount: 2 });
    s = record(s, { won: false, missCount: 6 });
    s = record(s, { won: true, missCount: 0 });
    expect(s).toMatchObject({ played: 4, won: 3, streak: 1, best: 2, dist: { 2: 2, 0: 1 } });
    expect(winRate(s)).toBe(75);
  });

  it('daily streak grows on back to back days and resets after a gap', () => {
    let s = record(emptyStats(), { won: true, missCount: 1, daily: '2026-12-01' });
    s = record(s, { won: true, missCount: 1, daily: '2026-12-02' });
    expect(s.daily.streak).toBe(2);
    expect(liveDailyStreak(s, '2026-12-03')).toBe(2);
    expect(liveDailyStreak(s, '2026-12-04')).toBe(0);
    s = record(s, { won: true, missCount: 1, daily: '2026-12-05' });
    expect(s.daily).toMatchObject({ streak: 1, best: 2, played: 3 });
  });

  it('the same daily puzzle only counts once', () => {
    const s = record(emptyStats(), { won: true, missCount: 1, daily: '2026-12-01' });
    expect(record(s, { won: true, missCount: 1, daily: '2026-12-01' })).toBe(s);
  });

  it('parses saved stats safely', () => {
    expect(parseStats(null)).toEqual(emptyStats());
    expect(parseStats('not json')).toEqual(emptyStats());
    expect(parseStats('{"played":3,"daily":{"streak":2}}')).toMatchObject({ played: 3, daily: { streak: 2, best: 0 } });
  });
});

describe('share', () => {
  it('never includes the word or its letters', () => {
    const g = play(newGame('penguin', 'normal'), 'ezpngui');
    const text = shareText(g, { mode: 'daily', dateKey: '2026-12-05', url: 'https://hangman.shyammakwana.com' });
    expect(status(g)).toBe('won');
    expect(text).toContain('Hangman daily, Dec 5');
    expect(text).toContain('Solved a 7 letter word with 1 life lost');
    expect(text).toContain('🟩🟥🟩🟩🟩🟩🟩');
    expect(text.toLowerCase()).not.toContain('penguin');
  });

  it('describes a loss without the answer', () => {
    const g = play(newGame('owl', 'hard'), 'abcde');
    const text = shareText(g, { mode: 'friend', url: 'x' });
    expect(text).toContain('Did not solve');
    expect(text).not.toContain('owl');
  });
});
