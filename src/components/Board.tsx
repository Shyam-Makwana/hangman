import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  canHint, guess, hint, isLetter, keyState, letterCount, livesLeft, maskedWord, missCount, partsShown, status, type Game,
} from '../game/engine';
import { Figure, TOTAL_PARTS, type FigureKind } from './Figure';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

interface Props {
  game: Game;
  onChange: (g: Game) => void;
  figure: FigureKind;
  clue: ReactNode;
  result: ReactNode;
}

export function Board({ game, onChange, figure, clue, result }: Props) {
  const st = status(game);
  const [said, setSaid] = useState('');
  const gameRef = useRef(game);
  gameRef.current = game;

  const press = (l: string) => {
    const g = gameRef.current;
    const next = guess(g, l);
    if (next === g) return;
    onChange(next);
    const s = status(next);
    setSaid(
      s === 'won' ? 'You found the word.' : s === 'lost' ? 'Out of lives.' :
      next.word.includes(l) ? `${l.toUpperCase()} is in the word.` : `No ${l.toUpperCase()}. ${livesLeft(next)} lives left.`,
    );
  };

  const useHint = () => {
    const next = hint(gameRef.current);
    if (next === gameRef.current) return;
    onChange(next);
    setSaid(`Hint shows the letter ${next.revealedByHint.at(-1)!.toUpperCase()}.`);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]'))) return;
      const k = e.key.toLowerCase();
      if (k.length === 1 && isLetter(k) && status(gameRef.current) === 'playing') {
        e.preventDefault();
        press(k);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mask = maskedWord(game, st === 'lost');
  const lives = livesLeft(game);
  const misses = missCount(game);
  const words = game.word.split(' ');
  let idx = 0;

  return (
    <div className={`board is-${st}`}>
      <div className="pad">
        <Figure kind={figure} shown={partsShown(misses, game.maxMisses, TOTAL_PARTS)} status={st} />
        <p className="lives" aria-label={`${lives} of ${game.maxMisses} lives left`}>
          {Array.from({ length: game.maxMisses }, (_, i) => (
            <span key={i} className={`life${i < lives ? '' : ' gone'}`} aria-hidden="true" />
          ))}
          <span className="lives-text" aria-hidden="true">{lives} {lives === 1 ? 'life' : 'lives'} left</span>
        </p>
      </div>

      <div className="play">
        <div className="clue">{clue} <span className="clue-len">{letterCount(game.word)} letters</span></div>
        <div className="word" aria-label={`Word: ${mask.map((c) => (c === null ? 'blank' : c === ' ' ? 'space' : c)).join(', ')}`}>
          {words.map((w, wi) => {
            const cells = [...w].map((ch) => {
              const i = idx++;
              const shownCh = mask[i];
              const missed = st === 'lost' && isLetter(ch) && !game.guessed.includes(ch) && !game.revealedByHint.includes(ch);
              return (
                <span
                  key={i}
                  className={`tile${shownCh ? ' open' : ''}${isLetter(ch) ? '' : ' mark'}${missed ? ' missed' : ''}${game.revealedByHint.includes(ch) ? ' hinted' : ''}`}
                  style={{ ['--i' as string]: i }}
                  aria-hidden="true"
                >
                  {shownCh ?? ''}
                </span>
              );
            });
            idx++;
            return <span key={wi} className="word-part">{cells}</span>;
          })}
        </div>
        <p className="sr-only" aria-live="polite">{said}</p>

        {st === 'playing' ? (
          <>
            <div className="keyboard" role="group" aria-label="Letters">
              {ROWS.map((row) => (
                <div key={row} className="krow">
                  {[...row].map((l) => {
                    const ks = keyState(game, l);
                    return (
                      <button
                        key={l}
                        type="button"
                        className={`key ${ks}`}
                        disabled={ks !== 'idle'}
                        onClick={() => press(l)}
                        aria-label={ks === 'idle' ? l.toUpperCase() : `${l.toUpperCase()}, ${ks === 'miss' ? 'not in the word' : 'in the word'}`}
                      >
                        {l}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="tools">
              <button type="button" className="btn ghost" onClick={useHint} disabled={!canHint(game)}>
                Show a letter{' '}
                <span className="muted">
                  {game.hintsLeft === 0 ? '(no hints left)' : lives <= 1 ? '(not on your last life)' : `(uses a life, ${game.hintsLeft} ${game.hintsLeft === 1 ? 'hint' : 'hints'} left)`}
                </span>
              </button>
            </div>
          </>
        ) : (
          result
        )}
      </div>
    </div>
  );
}
