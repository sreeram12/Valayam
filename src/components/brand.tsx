import type { ReactNode } from 'react';
import type { CategoryId } from '../types';

/*
 * Valayam brand pieces, drawn in the Lagoon colours from global.css:
 * the "Around the block" mark, the interest icons, and the spot
 * illustrations for empty, loading and error states.
 *
 * The mark's geometry matches scripts/make-icons.py (Android icon, favicon):
 * a 3x3 grid of city blocks, a loop around the centre one, and a coral start
 * dot where the loop begins and ends.
 */

const BLOCKS = [10, 46, 82].flatMap((x) => [10, 46, 82].map((y) => [x, y] as const));

/** The mark alone, in a 120-unit box. `tone` picks colours for light UI or the gradient hero. */
export function BrandMark({ size = 32, tone = 'ui' }: { size?: number; tone?: 'ui' | 'onHero' }) {
  const fg = tone === 'onHero' ? 'var(--color-hero-ink)' : 'var(--color-accent)';
  const hole = tone === 'onHero' ? 'none' : 'var(--color-surface)';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      {BLOCKS.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="28"
          height="28"
          rx="7"
          fill={fg}
          fillOpacity={x === 46 && y === 46 ? 0.45 : 0.24}
        />
      ))}
      <rect x="40" y="40" width="40" height="40" rx="13" fill="none" stroke={fg} strokeWidth="8" />
      {hole !== 'none' ? <circle cx="40" cy="80" r="12" fill={hole} /> : null}
      <circle cx="40" cy="80" r="8.5" fill="var(--color-sun)" />
    </svg>
  );
}

/** The app-icon badge: the mark in white on the Lagoon gradient. Same art as the favicon. */
export function BrandBadge({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="brandBadgeGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00A36C" />
          <stop offset="1" stopColor="#00798A" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="30" fill="url(#brandBadgeGradient)" />
      <g transform="translate(18 18) scale(0.7)">
        {BLOCKS.map(([x, y]) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="28"
            height="28"
            rx="7"
            fill="#FFFFFF"
            fillOpacity={x === 46 && y === 46 ? 0.45 : 0.28}
          />
        ))}
        <rect x="40" y="40" width="40" height="40" rx="13" fill="none" stroke="#FFFFFF" strokeWidth="8" />
        <circle cx="40" cy="80" r="11" fill="#00877A" />
        <circle cx="40" cy="80" r="8.5" fill="#FF7A59" />
      </g>
    </svg>
  );
}

/** Badge plus the name, for headers. The name is real text, so it reads and translates. */
export function BrandLockup({ size = 28 }: { size?: number }) {
  return (
    <span className="brand-lockup">
      <BrandBadge size={size} />
      <span className="brand-name">Valayam</span>
    </span>
  );
}

/* ---------- Interest icons (24 grid, 2 stroke, round, no fill) ---------- */

const CAT_PATHS: Record<CategoryId, ReactNode> = {
  nature: (
    <>
      <path d="M12 3l5 7h-3l4 6H6l4-6H7z" />
      <path d="M12 16v5" />
    </>
  ),
  art: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M4 16l5-5 4 4 2-2 5 5" />
      <circle cx="15.5" cy="9.5" r="1.5" />
    </>
  ),
  history: (
    <>
      <path d="M4 20h16M5 9h14M12 4l8 5H4z" />
      <path d="M7 9v9M12 9v9M17 9v9" />
    </>
  ),
  views: (
    <>
      <path d="M3 19l6-9 4 5 3-3 5 7z" />
      <circle cx="17" cy="6" r="2" />
    </>
  ),
  food: (
    <>
      <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3" />
    </>
  ),
  architecture: (
    <>
      <path d="M4 20h16M6 20V9l6-4 6 4v11" />
      <path d="M10 20v-5h4v5M9 11h.01M15 11h.01" />
    </>
  ),
};

export function CatIcon({ cat, size = 18 }: { cat: CategoryId; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {CAT_PATHS[cat]}
    </svg>
  );
}

/* ---------- Spot illustrations (empty, loading, error) ----------
 * One language for all of them: a soft disc, a few faint city blocks, the
 * loop line in the accent colour, and the coral start dot. Flat, no people.
 * 160 x 112 box; colours come from the theme, so they work light and dark.
 */

function SpotFrame({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <svg
      className="spot"
      width="160"
      height="112"
      viewBox="0 0 160 112"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <circle cx="80" cy="56" r="50" fill="var(--color-soft)" />
      {/* Faint blocks: the city the loop sits in. */}
      {[
        [46, 22],
        [70, 22],
        [94, 22],
        [46, 46],
        [94, 46],
        [46, 70],
        [70, 70],
        [94, 70],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="20" height="20" rx="5" fill="var(--color-accent)" fillOpacity="0.14" />
      ))}
      {children}
    </svg>
  );
}

/** Looking for loops: the loop drawing itself around the centre block. */
export function SpotFinding({ label }: { label?: string }) {
  return (
    <SpotFrame label={label}>
      <rect x="70" y="46" width="20" height="20" rx="5" fill="var(--color-accent)" fillOpacity="0.3" />
      <rect
        className="spot-loop"
        x="63"
        y="39"
        width="34"
        height="34"
        rx="11"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="5"
        strokeLinecap="round"
        pathLength={100}
      />
      <circle cx="63" cy="73" r="6.5" fill="var(--color-sun)" stroke="var(--color-soft)" strokeWidth="3" />
    </SpotFrame>
  );
}

/** Location is off: a pin with a line through it. */
export function SpotLocationOff({ label }: { label?: string }) {
  return (
    <SpotFrame label={label}>
      <path d="M80 86 L66 64 A17 17 0 1 1 94 64 Z" fill="var(--color-accent)" />
      <circle cx="80" cy="50" r="7" fill="var(--color-soft)" />
      <path d="M58 30 L102 82" stroke="var(--color-ink)" strokeWidth="5" strokeLinecap="round" />
      <path d="M58 30 L102 82" stroke="var(--color-soft)" strokeWidth="1.5" strokeLinecap="round" transform="translate(-3 2.5)" />
    </SpotFrame>
  );
}

/** Outside our cities: you (coral) a dotted way away from the nearest loop. */
export function SpotOutside({ label }: { label?: string }) {
  return (
    <SpotFrame label={label}>
      <rect x="40" y="38" width="34" height="34" rx="11" fill="none" stroke="var(--color-accent)" strokeWidth="5" strokeDasharray="6 6" />
      <path d="M78 56 Q 98 40 112 52" stroke="var(--color-accent)" strokeWidth="3" fill="none" strokeDasharray="3 6" strokeLinecap="round" />
      <circle cx="118" cy="56" r="7.5" fill="var(--color-sun)" stroke="var(--color-soft)" strokeWidth="3" />
    </SpotFrame>
  );
}

/** Nothing fits the time: the loop is open, with a clock beside it. */
export function SpotNothingFits({ label }: { label?: string }) {
  return (
    <SpotFrame label={label}>
      <path d="M63 60 V52 A11 11 0 0 1 74 41 H86 A11 11 0 0 1 97 52 V62" fill="none" stroke="var(--color-accent)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="63" cy="73" r="6.5" fill="var(--color-sun)" stroke="var(--color-soft)" strokeWidth="3" />
      <circle cx="104" cy="78" r="13" fill="var(--color-surface)" stroke="var(--color-ink)" strokeWidth="3" />
      <path d="M104 71 V78 L109 81" stroke="var(--color-ink)" strokeWidth="3" fill="none" strokeLinecap="round" />
    </SpotFrame>
  );
}
