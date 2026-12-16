import { useId, type ReactNode } from 'react';

const CELL = 40;
const CELLS = 12;

/** FNV-1a: the same text always gives the same cloth. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

const CORNERS = [
  [0, CELL],
  [0, 0],
  [CELL, 0],
  [CELL, CELL],
] as const;

/** One square of the cloth. The signal motif is the logo's arcs, turned to face any corner. */
function motif(kind: number, turn: number): ReactNode {
  const [x, y] = CORNERS[turn % 4]!;
  if (kind === 0 || kind === 1) {
    const [dot, arcs] = kind === 0 ? ['var(--marigold)', '#fff'] : ['#fff', 'var(--marigold)'];
    return (
      <>
        <circle cx={x} cy={y} r="11" fill={dot} />
        <circle cx={x} cy={y} r="20" fill="none" stroke={arcs} strokeWidth="5" />
        <circle cx={x} cy={y} r="32" fill="none" stroke={arcs} strokeWidth="5" />
      </>
    );
  }
  if (kind === 2) {
    return (
      <>
        <circle cx="20" cy="20" r="15" fill="none" stroke="var(--field-soft)" strokeWidth="5" />
        <circle cx="20" cy="20" r="6" fill="#fff" />
      </>
    );
  }
  if (kind === 3) return <circle cx={x} cy={y} r={CELL} fill="var(--marigold)" />;
  return [10, 30].flatMap((cx) =>
    [10, 30].map((cy) => <path key={`${cx}-${cy}`} d={`M${cx} ${cy - 7}l7 7l-7 7l-7 -7z`} fill="var(--field-soft)" />),
  );
}

/**
 * A strip of adire-style cloth, drawn from `seed`: every voucher code and every customer gets a
 * pattern of their own. Decorative only.
 */
export function Cloth({ seed, className = '' }: { seed: string; className?: string }) {
  const id = useId();
  let previous = -1;
  const cells = Array.from({ length: CELLS }, (_, i) => {
    const h = hash(`${i}:${seed}`);
    let kind = (h >>> 8) % 5;
    if (kind === previous) kind = (kind + 1) % 5;
    previous = kind;
    return (
      <svg key={i} x={i * CELL} width={CELL} height={CELL}>
        {motif(kind, h >>> 16)}
      </svg>
    );
  });
  return (
    <svg className={`cloth ${className}`} aria-hidden="true">
      {/* Twice the strip's height, so rounding never shows a sliver of the next row. */}
      <pattern id={id} width={CELL * CELLS} height={CELL * 2} patternUnits="userSpaceOnUse">
        {cells}
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
