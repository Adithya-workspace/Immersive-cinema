import { useState } from 'react';
import { useAspect } from '../../hooks/useAspect';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Seat } from '../../types';
import { CATEGORY_META } from '../../data/auditoriumConfig';
import { RatingBadge } from '../../components/seat/RatingBadge';
import { PlanDiagram, VisibilityGrid } from './PlanDiagram';
import { analyseSeat, screenInView } from './perspective';
import type { Auditorium } from './seatLayout';

export function SeatPerspective({ auditorium, seat }: { auditorium: Auditorium; seat: Seat }) {
  const p = analyseSeat(auditorium, seat);
  const [open, setOpen] = useState(() => window.innerWidth >= 768 && window.innerHeight >= 600);
  const view = screenInView(auditorium, seat, useAspect());
  const side = Math.abs(p.lateralOffset) < 0.5 ? 'centred' : `${Math.abs(p.lateralOffset).toFixed(1)} m ${p.lateralOffset < 0 ? 'left' : 'right'}`;

  return (
    <section className="panel max-h-[calc(100dvh-15rem)] w-full overflow-y-auto p-3 md:max-h-[calc(100dvh-14rem)] md:w-72 md:p-4" aria-label={`View details for seat ${seat.id}`} data-testid="perspective-panel">
      <button className="flex w-full items-center justify-between gap-3 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>
          <span className="text-2xl font-semibold leading-none text-cream">{seat.id}</span>
          <span className="ml-2 text-xs text-muted">Row {seat.row} · {CATEGORY_META[seat.category].label}</span>
        </span>
        <span className="flex items-center gap-2">
          <RatingBadge rating={p.rating} />
          {open ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </span>
      </button>

      <dl className="mt-2 grid md:mt-3 grid-cols-3 gap-2 text-center">
        {[
          ['Distance', `${p.distance.toFixed(1)} m`],
          ['View angle', `${p.horizontalAngle.toFixed(0)}°`],
          ['Visibility', `${Math.floor(p.visibility.percent)}%`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-white/5 py-1 md:py-2">
            <dt className="text-[10px] uppercase tracking-wider text-muted">{label}</dt>
            <dd className="text-base font-semibold text-cream">{value}</dd>
          </div>
        ))}
      </dl>

      {view.inFramePercent < 99 && (
        <p className="mt-2 text-[11px] leading-snug text-amber">
          {Math.floor(view.inFramePercent)}% of the screen fits this view. Drag to look across{window.innerHeight > window.innerWidth ? ', or turn your phone' : ''}.
        </p>
      )}

      {open && (
        <div className="mt-3 space-y-3 text-xs">
          <div>
            <div className="mb-1 flex justify-between text-muted">
              <span>Screen visibility</span>
              <span className="text-cream">{p.visibilityRating}</span>
            </div>
            <VisibilityGrid p={p} />
          </div>
          <PlanDiagram auditorium={auditorium} p={p} className="mx-auto h-28 w-full" />
          <ul className="space-y-1.5">
            {p.factors.map((f) => (
              <li key={f.key} className="flex items-start gap-2">
                <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${['bg-rose-400', 'bg-orange-300', 'bg-lime-300', 'bg-emerald-400'][f.score]}`} />
                <span className="flex-1">
                  <span className="text-cream">{f.label}: {f.value}</span>
                  <span className="block text-muted">{f.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-muted">Screen width spans {view.widthPercent.toFixed(0)}% of this preview.</p>
          <p className="text-muted">
            Screen height {p.verticalAngle.toFixed(0)}° · {p.planeDistance.toFixed(1)} m from screen plane · {side} of centre · eye height {(p.eye[1] - seat.floorY).toFixed(2)} m
          </p>
        </div>
      )}
      <p className="mt-2 border-t border-white/10 pt-2 text-[10px] leading-snug text-muted">
        Geometric estimate from this 3D model with every seat ahead filled, not a measurement of a real theatre.
      </p>
    </section>
  );
}
