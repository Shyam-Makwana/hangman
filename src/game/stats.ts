import { daysBetween } from './words';

export interface Stats {
  played: number;
  won: number;
  streak: number;
  best: number;
  /** Wins grouped by how many lives were lost. */
  dist: Record<string, number>;
  daily: { last: string | null; streak: number; best: number; played: number; won: number };
}

export const emptyStats = (): Stats => ({
  played: 0,
  won: 0,
  streak: 0,
  best: 0,
  dist: {},
  daily: { last: null, streak: 0, best: 0, played: 0, won: 0 },
});

export interface Result {
  won: boolean;
  missCount: number;
  daily?: string;
}

export function record(s: Stats, r: Result): Stats {
  const streak = r.won ? s.streak + 1 : 0;
  const dist = r.won ? { ...s.dist, [r.missCount]: (s.dist[r.missCount] ?? 0) + 1 } : s.dist;
  let daily = s.daily;
  if (r.daily) {
    if (daily.last === r.daily) return s;
    const chained = daily.last !== null && daysBetween(daily.last, r.daily) === 1;
    const dStreak = r.won ? (chained ? daily.streak + 1 : 1) : 0;
    daily = {
      last: r.daily,
      streak: dStreak,
      best: Math.max(daily.best, dStreak),
      played: daily.played + 1,
      won: daily.won + (r.won ? 1 : 0),
    };
  }
  return { played: s.played + 1, won: s.won + (r.won ? 1 : 0), streak, best: Math.max(s.best, streak), dist, daily };
}

/** Daily streak shown as 0 once a day has been skipped. */
export function liveDailyStreak(s: Stats, today: string) {
  if (!s.daily.last) return 0;
  return daysBetween(s.daily.last, today) <= 1 ? s.daily.streak : 0;
}

export const winRate = (s: Stats) => (s.played ? Math.round((s.won / s.played) * 100) : 0);

export function parseStats(raw: string | null): Stats {
  const base = emptyStats();
  if (!raw) return base;
  try {
    const v = JSON.parse(raw);
    if (typeof v !== 'object' || v === null) return base;
    return { ...base, ...v, dist: { ...v.dist }, daily: { ...base.daily, ...v.daily } };
  } catch {
    return base;
  }
}
