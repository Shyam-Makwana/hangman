import { isLetter, missCount, status, type Game } from './engine';

export interface ShareContext {
  mode: 'daily' | 'free' | 'friend';
  dateKey?: string;
  categoryName?: string;
  url: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function prettyDate(key: string) {
  const [, m, d] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

/** A result summary with no letters from the word, so it is safe to post. */
export function shareText(g: Game, ctx: ShareContext): string {
  const won = status(g) === 'won';
  const title =
    ctx.mode === 'daily' && ctx.dateKey
      ? `Hangman daily, ${prettyDate(ctx.dateKey)}`
      : ctx.mode === 'friend'
        ? "Hangman, a friend's word"
        : `Hangman${ctx.categoryName ? `, ${ctx.categoryName}` : ''}`;
  const lost = missCount(g);
  const lives = '❤️'.repeat(Math.max(0, g.maxMisses - lost)) + '🤍'.repeat(Math.min(lost, g.maxMisses));
  const trail = g.guessed.map((l) => (g.word.includes(l) ? '🟩' : '🟥')).join('') + '🟨'.repeat(g.revealedByHint.length);
  const length = [...g.word].filter(isLetter).length;
  const line = won
    ? `Solved a ${length} letter word with ${lost === 0 ? 'no lives lost' : `${lost} ${lost === 1 ? 'life' : 'lives'} lost`}`
    : `Did not solve a ${length} letter word this time`;
  return [title, line, lives, trail, ctx.url].filter(Boolean).join('\n');
}
