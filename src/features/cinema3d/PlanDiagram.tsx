import type { Perspective } from './perspective';
import type { Auditorium } from './seatLayout';

/** Small top-down sketch: screen, centre line, the seat and its viewing wedge. */
export function PlanDiagram({ auditorium, p, className = '' }: { auditorium: Auditorium; p: Perspective; className?: string }) {
  const { width } = auditorium.config.screen;
  const W = auditorium.config.room.width;
  const D = auditorium.depth;
  const [x, , z] = p.eye;
  return (
    <svg viewBox={`${-W / 2} -1.4 ${W} ${D + 1.8}`} className={className} role="img" aria-label="Seat position relative to the screen">
      <path d={`M ${x} ${z} L ${-width / 2} 0 L ${width / 2} 0 Z`} fill="#ffc24d" opacity="0.16" />
      <line x1={x} y1={z} x2={-width / 2} y2={0} stroke="#ffc24d" strokeWidth="0.09" />
      <line x1={x} y1={z} x2={width / 2} y2={0} stroke="#ffc24d" strokeWidth="0.09" />
      <line x1="0" y1="0" x2="0" y2={D} stroke="#fff" strokeOpacity="0.25" strokeWidth="0.08" strokeDasharray="0.5 0.4" />
      <line x1={x} y1={z} x2="0" y2="0" stroke="#ffe3a6" strokeWidth="0.12" strokeDasharray="0.35 0.25" />
      <line x1={-width / 2} y1="0" x2={width / 2} y2="0" stroke="#f4efe6" strokeWidth="0.45" strokeLinecap="round" />
      {auditorium.rows.map((r) => (
        <line key={r.label} x1={-auditorium.seatSpan / 2} x2={auditorium.seatSpan / 2} y1={r.z} y2={r.z} stroke="#fff" strokeOpacity="0.14" strokeWidth="0.3" />
      ))}
      <circle cx={x} cy={z} r="0.45" fill="#ffc24d" />
      <text x="0" y="-0.6" textAnchor="middle" fontSize="0.85" fill="#fff" opacity="0.6">SCREEN</text>
    </svg>
  );
}

/** Screen as seen from the seat: dark patches are sample points that are blocked. */
export function VisibilityGrid({ p }: { p: Perspective }) {
  const rows = p.visibility.cells.length;
  const cols = p.visibility.cells[0].length;
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" className="h-10 w-full rounded-sm" role="img" aria-label={`${Math.floor(p.visibility.percent)} percent of screen sample points are unobstructed`}>
      <rect width={cols} height={rows} fill="#d9d2c3" />
      {p.visibility.cells.flatMap((line, r) => line.map((ok, c) => (ok ? null : <rect key={`${r}-${c}`} x={c} y={r} width="1.02" height="1.02" fill="#8b2b35" />)))}
    </svg>
  );
}
