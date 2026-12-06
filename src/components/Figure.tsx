import type { Status } from '../game/engine';

export type FigureKind = 'classic' | 'snowman' | 'balloon';

export const FIGURES: { id: FigureKind; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'snowman', label: 'Snowman' },
  { id: 'balloon', label: 'Balloon' },
];

type Part = { d: string; fill?: boolean; tone?: 'accent' | 'sun' | 'coral' };

// Every figure has 8 parts drawn in order; misses are scaled onto them.
const PARTS: Record<FigureKind, Part[]> = {
  classic: [
    { d: 'M30 200 H130' },
    { d: 'M60 200 V28' },
    { d: 'M54 30 H146 M60 66 L96 30' },
    { d: 'M140 30 V58' },
    { d: 'M140 58 a16 16 0 1 0 0.1 0', tone: 'accent' },
    { d: 'M140 90 V140', tone: 'accent' },
    { d: 'M140 104 L118 124 M140 104 L162 124', tone: 'accent' },
    { d: 'M140 140 L122 172 M140 140 L158 172', tone: 'accent' },
  ],
  snowman: [
    { d: 'M24 196 Q100 186 176 196' },
    { d: 'M100 196 a38 34 0 1 1 0.1 0' },
    { d: 'M100 128 a28 26 0 1 1 0.1 0' },
    { d: 'M100 76 a21 20 0 1 1 0.1 0' },
    { d: 'M92 52 h0.1 M108 52 h0.1 M100 60 l16 4 l-16 2', tone: 'sun' },
    { d: 'M74 104 L44 88 M52 92 L46 80 M126 104 L156 86 M148 90 L152 78' },
    { d: 'M78 36 H122 M86 36 V12 H114 V36', tone: 'accent' },
    { d: 'M80 78 Q100 88 120 78 M112 82 L118 104', tone: 'coral' },
  ],
  balloon: [
    { d: 'M24 204 H176' },
    { d: 'M82 168 H118 L114 194 H86 Z' },
    { d: 'M82 168 L70 120 M118 168 L130 120 M100 168 V128' },
    { d: 'M70 120 C40 94 44 22 100 20 C156 22 160 94 130 120 Z', tone: 'coral' },
    { d: 'M100 20 C80 40 80 100 92 124 M100 20 C120 40 120 100 108 124', tone: 'coral' },
    { d: 'M52 70 Q100 82 148 70', tone: 'sun' },
    { d: 'M94 166 a6 6 0 1 1 12 0 M95 160 l-2 -4 M105 160 l2 -4', tone: 'accent' },
    { d: 'M120 176 q8 4 6 12 M80 176 q-8 4 -6 12', tone: 'sun' },
  ],
};

export const TOTAL_PARTS = 8;

const CHEER = [
  'M30 40 v-16 M22 32 h16',
  'M178 14 v16 M170 22 h16',
  'M156 112 q10 -10 20 0',
  'M26 120 q8 -12 16 0',
  'M150 60 h0.1',
  'M40 80 h0.1',
];

export function Figure({ kind, shown, status }: { kind: FigureKind; shown: number; status: Status }) {
  const parts = PARTS[kind];
  const draw = (p: Part, i: number) => (
    <path key={`${kind}-${i}`} d={p.d} pathLength={1} className={`part${i < shown ? ' on' : ''}${p.tone ? ` tone-${p.tone}` : ''}`} />
  );
  return (
    <svg className={`figure figure-${kind} is-${status}`} viewBox="0 0 200 220" role="img" aria-label={`Drawing with ${shown} of ${TOTAL_PARTS} parts`}>
      <g className="guide" aria-hidden="true">
        {parts.map((p, i) => <path key={i} d={p.d} />)}
      </g>
      {draw(parts[0], 0)}
      <g className="figure-body">{parts.slice(1).map((p, i) => draw(p, i + 1))}</g>
      {status === 'won' && (
        <g className="cheer" aria-hidden="true">
          {CHEER.map((d, i) => (
            <path key={i} d={d} pathLength={1} className={`part on cheer-${i % 3}`} style={{ animationDelay: `${i * 90}ms` }} />
          ))}
        </g>
      )}
    </svg>
  );
}
