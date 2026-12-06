import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { DIFFICULTY, missCount, newGame, status, validateSecret, type Difficulty, type Game } from './game/engine';
import { CATEGORIES, categoryById, dailyWord, dateKey, pickWord } from './game/words';
import { liveDailyStreak, winRate, type Stats } from './game/stats';
import { prettyDate, shareText, type ShareContext } from './game/share';
import { Board } from './components/Board';
import { FIGURES, type FigureKind } from './components/Figure';
import { loadDaily, loadRecent, loadSettings, loadStats, pushRecent, saveDaily, saveResult, saveSettings, type Settings } from './storage';

type Route = '/' | '/daily' | '/friend';
const ROUTES: Route[] = ['/', '/daily', '/friend'];
const toRoute = (p: string): Route => (ROUTES.includes(p as Route) ? (p as Route) : '/');
const SITE = 'https://hangman.shyammakwana.com';

function useRoute() {
  const [route, setRoute] = useState<Route>(() => toRoute(location.pathname));
  useEffect(() => {
    if (location.pathname !== route) history.replaceState(null, '', route);
    const onPop = () => setRoute(toRoute(location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const go = useCallback((r: Route) => {
    if (r !== location.pathname) history.pushState(null, '', r);
    setRoute(r);
    window.scrollTo(0, 0);
  }, []);
  return [route, go] as const;
}

function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const t = document.documentElement.dataset.theme;
    if (t === 'light' || t === 'dark') return t;
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('hm-theme', next);
    } catch {
      /* ignore */
    }
    setTheme(next);
  };
  return [theme, toggle] as const;
}

function randomWord(s: Settings) {
  const cat = s.category === 'mix' ? CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)].id : s.category;
  return { word: pickWord(cat, s.difficulty, loadRecent()), categoryId: cat };
}

export function App() {
  const [route, go] = useRoute();
  const [theme, toggleTheme] = useTheme();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [stats, setStats] = useState<Stats>(loadStats);
  const [toast, setToast] = useState('');
  const statsRef = useRef<HTMLDialogElement>(null);

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
    return next;
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const share = async (g: Game, ctx: Omit<ShareContext, 'url'>) => {
    const text = shareText(g, { ...ctx, url: SITE });
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setToast('Result copied. Paste it anywhere.');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setToast('Could not copy. Your browser blocked the clipboard.');
    }
  };

  const onFinish = (r: { won: boolean; missCount: number; daily?: string }) => setStats(saveResult(r));

  return (
    <>
      <header className="top">
        <a
          className="brand"
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
        >
          <svg viewBox="0 0 40 40" aria-hidden="true" className="brand-mark">
            <path d="M8 34h16M12 34V6h16v5" />
            <circle cx="28" cy="17" r="5" />
          </svg>
          hangman
        </a>
        <nav className="tabs" aria-label="Game modes">
          {([['/', 'Play'], ['/daily', 'Daily word'], ['/friend', 'With a friend']] as const).map(([r, label]) => (
            <a
              key={r}
              href={r}
              aria-current={route === r ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                go(r);
              }}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="top-actions">
          <button type="button" className="icon-btn" onClick={() => statsRef.current?.showModal()} aria-label="Your stats">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V5M19 20v-6" /></svg>
          </button>
          <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2l1.8 1.8M17 17l1.8 1.8M5.2 18.8 7 17M17 7l1.8-1.8" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
            )}
          </button>
        </div>
      </header>

      <main>
        {route === '/' && <FreePlay settings={settings} update={update} onFinish={onFinish} share={share} stats={stats} />}
        {route === '/daily' && <Daily settings={settings} update={update} onFinish={onFinish} share={share} stats={stats} go={go} />}
        {route === '/friend' && <Friend settings={settings} update={update} share={share} />}
      </main>

      <footer className="foot">
        <p>
          Started as a small project to learn Python, React and JavaScript. The code is on{' '}
          <a href="https://github.com/Shyam-Makwana/hangman">GitHub</a>, and more of my work is at{' '}
          <a href="https://shyammakwana.com">shyammakwana.com</a>.
        </p>
      </footer>

      <StatsDialog ref={statsRef} stats={stats} />
      <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </>
  );
}

type ShareFn = (g: Game, ctx: Omit<ShareContext, 'url'>) => void;
interface ModeProps {
  settings: Settings;
  update: (p: Partial<Settings>) => Settings;
}

function FigurePicker({ settings, update }: ModeProps) {
  return (
    <Segmented
      label="Drawing"
      value={settings.figure}
      options={FIGURES.map((f) => [f.id, f.label])}
      onChange={(v) => update({ figure: v as FigureKind })}
    />
  );
}

function Segmented({ label, value, options, onChange }: { label: string; value: string; options: (readonly [string, string])[]; onChange: (v: string) => void }) {
  return (
    <fieldset className="seg">
      <legend>{label}</legend>
      <div className="seg-row">
        {options.map(([v, text]) => (
          <label key={v} className={value === v ? 'on' : ''}>
            <input type="radio" name={label} value={v} checked={value === v} onChange={() => onChange(v)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function useFinish(game: Game, cb: () => void) {
  const done = useRef(status(game) !== 'playing');
  useEffect(() => {
    const over = status(game) !== 'playing';
    if (over && !done.current) cb();
    done.current = over;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);
}

function FreePlay({ settings, update, onFinish, share, stats }: ModeProps & { onFinish: (r: { won: boolean; missCount: number }) => void; share: ShareFn; stats: Stats }) {
  const start = (s: Settings) => {
    const { word, categoryId } = randomWord(s);
    pushRecent(word);
    return { game: newGame(word, s.difficulty), categoryId };
  };
  const [round, setRound] = useState(() => start(settings));
  const { game, categoryId } = round;
  const st = status(game);

  useFinish(game, () => onFinish({ won: st === 'won', missCount: missCount(game) }));

  const catName = categoryById(categoryId).name;
  return (
    <section className="mode" aria-labelledby="free-title">
      <h1 id="free-title" className="sr-only">Play hangman</h1>
      <div className="settings">
        <label className="field">
          <span>Category</span>
          <select
            value={settings.category}
            onChange={(e) => setRound(start(update({ category: e.target.value })))}
          >
            <option value="mix">Any category</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <Segmented
          label="Difficulty"
          value={settings.difficulty}
          options={(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => [d, DIFFICULTY[d].label])}
          onChange={(v) => setRound(start(update({ difficulty: v as Difficulty })))}
        />
        <FigurePicker settings={settings} update={update} />
      </div>
      <Board
        game={game}
        onChange={(g) => setRound({ ...round, game: g })}
        figure={settings.figure}
        clue={<span className="clue-cat">{catName}</span>}
        result={
          <Result game={game} figure={settings.figure}>
            <p className="result-meta">
              Won {stats.won} of {stats.played}. Streak {stats.streak}, best {stats.best}.
            </p>
            <div className="result-actions">
              <button type="button" className="btn primary" onClick={() => setRound(start(settings))}>Next word</button>
              <button type="button" className="btn" onClick={() => share(game, { mode: 'free', categoryName: catName })}>Share result</button>
            </div>
          </Result>
        }
      />
    </section>
  );
}

function Result({ game, figure, children }: { game: Game; figure: FigureKind; children: React.ReactNode }) {
  const won = status(game) === 'won';
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector('button')?.focus();
  }, []);
  const lostLine: Record<FigureKind, string> = {
    classic: 'Out of lives.',
    snowman: 'The snowman is done, and the word got away.',
    balloon: 'The balloon floated away.',
  };
  return (
    <div className="result" ref={box}>
      <h2 className="result-title">{won ? 'You got it!' : 'Not this time.'}</h2>
      <p>
        {won ? (missCount(game) === 0 ? 'Not a single life lost.' : `${missCount(game)} ${missCount(game) === 1 ? 'life' : 'lives'} lost.`) : lostLine[figure]}{' '}
        The word was <strong className="answer">{game.word}</strong>.
      </p>
      {children}
    </div>
  );
}

function Daily({ settings, update, onFinish, share, stats, go }: ModeProps & { onFinish: (r: { won: boolean; missCount: number; daily: string }) => void; share: ShareFn; stats: Stats; go: (r: Route) => void }) {
  const [key] = useState(() => dateKey());
  const daily = dailyWord(key);
  const [game, setGame] = useState<Game>(() => {
    const saved = loadDaily(key);
    return saved && saved.word === daily.word ? saved : newGame(daily.word, 'normal');
  });
  const st = status(game);
  useFinish(game, () => onFinish({ won: st === 'won', missCount: missCount(game), daily: key }));
  const set = (g: Game) => {
    setGame(g);
    saveDaily(key, g);
  };
  const streak = liveDailyStreak(stats, key);
  const catName = categoryById(daily.categoryId).name;

  return (
    <section className="mode" aria-labelledby="daily-title">
      <div className="settings">
        <div className="daily-head">
          <h1 id="daily-title">Daily word for {prettyDate(key)}</h1>
          <p className="muted">Same word for everyone today. Daily streak {streak}, best {stats.daily.best}.</p>
        </div>
        <FigurePicker settings={settings} update={update} />
      </div>
      <Board
        game={game}
        onChange={set}
        figure={settings.figure}
        clue={<span className="clue-cat">{catName}</span>}
        result={
          <Result game={game} figure={settings.figure}>
            <p className="result-meta">A new word arrives at midnight. Daily streak {streak}.</p>
            <div className="result-actions">
              <button type="button" className="btn primary" onClick={() => share(game, { mode: 'daily', dateKey: key })}>Share result</button>
              <button type="button" className="btn" onClick={() => go('/')}>Play more words</button>
            </div>
          </Result>
        }
      />
    </section>
  );
}

function Friend({ settings, update, share }: ModeProps & { share: ShareFn }) {
  const [game, setGame] = useState<Game | null>(null);
  const [clue, setClue] = useState('');
  const [secret, setSecret] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const inputRef = useRef<HTMLInputElement>(null);

  const startGame = (e: FormEvent) => {
    e.preventDefault();
    const err = validateSecret(secret);
    setError(err);
    if (err) {
      inputRef.current?.focus();
      return;
    }
    setGame(newGame(secret, difficulty));
    setSecret('');
    setShow(false);
  };

  if (!game) {
    return (
      <section className="mode" aria-labelledby="friend-title">
        <form className="friend" onSubmit={startGame} noValidate>
          <h1 id="friend-title">Pick a word for a friend</h1>
          <p className="muted">Type a secret word or short phrase, then pass the screen over. They guess it one letter at a time.</p>
          <label className="field">
            <span>Secret word</span>
            <span className="secret">
              <input
                ref={inputRef}
                type={show ? 'text' : 'password'}
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={30}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'secret-error' : undefined}
              />
              <button type="button" className="btn ghost small" onClick={() => setShow(!show)} aria-pressed={show}>
                {show ? 'Hide' : 'Show'}
              </button>
            </span>
            {error && <span id="secret-error" className="error">{error}</span>}
          </label>
          <label className="field">
            <span>Clue for the guesser <span className="muted">(optional)</span></span>
            <input type="text" value={clue} onChange={(e) => setClue(e.target.value)} maxLength={40} placeholder="Something in the kitchen" />
          </label>
          <Segmented
            label="Lives"
            value={difficulty}
            options={(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => [d, `${DIFFICULTY[d].label}, ${DIFFICULTY[d].lives}`])}
            onChange={(v) => setDifficulty(v as Difficulty)}
          />
          <FigurePicker settings={settings} update={update} />
          <button type="submit" className="btn primary">Hide the word and start</button>
        </form>
      </section>
    );
  }

  return (
    <section className="mode" aria-labelledby="friend-play-title">
      <h1 id="friend-play-title" className="sr-only">Guess your friend's word</h1>
      <Board
        game={game}
        onChange={setGame}
        figure={settings.figure}
        clue={<span className="clue-cat">{clue.trim() || "A friend's word"}</span>}
        result={
          <Result game={game} figure={settings.figure}>
            <div className="result-actions">
              <button type="button" className="btn primary" onClick={() => setGame(null)}>Pick another word</button>
              <button type="button" className="btn" onClick={() => share(game, { mode: 'friend' })}>Share result</button>
            </div>
          </Result>
        }
      />
    </section>
  );
}

function StatsDialog({ stats, ref }: { stats: Stats; ref: React.Ref<HTMLDialogElement> }) {
  const max = Math.max(1, ...Object.values(stats.dist));
  const rows = Array.from({ length: 9 }, (_, i) => i).filter((i) => i <= 5 || stats.dist[i]);
  return (
    <dialog ref={ref} className="stats" aria-labelledby="stats-title" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="stats-inner">
        <h2 id="stats-title">Your stats</h2>
        <dl className="numbers">
          <div><dt>Played</dt><dd>{stats.played}</dd></div>
          <div><dt>Won</dt><dd>{winRate(stats)}%</dd></div>
          <div><dt>Streak</dt><dd>{stats.streak}</dd></div>
          <div><dt>Best streak</dt><dd>{stats.best}</dd></div>
          <div><dt>Daily streak</dt><dd>{liveDailyStreak(stats, dateKey())}</dd></div>
          <div><dt>Best daily</dt><dd>{stats.daily.best}</dd></div>
        </dl>
        <h3>Lives lost in games you won</h3>
        {stats.won ? (
          <ol className="dist">
            {rows.map((i) => (
              <li key={i}>
                <span className="dist-n">{i}</span>
                <span className="dist-bar" style={{ ['--w' as string]: `${((stats.dist[i] ?? 0) / max) * 100}%` }}>
                  <span>{stats.dist[i] ?? 0}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">Win a game to see this chart.</p>
        )}
        <p className="muted small">Saved in this browser only. Games with a friend's word are not counted.</p>
        <form method="dialog">
          <button className="btn primary" type="submit">Close</button>
        </form>
      </div>
    </dialog>
  );
}
