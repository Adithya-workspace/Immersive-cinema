import { useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import { CATEGORY_META } from '../../data/auditoriumConfig';
import type { SeatStatus } from '../../types';
import { useCinema } from '../../store/cinemaStore';
import { RatingBadge } from '../../components/seat/RatingBadge';
import { money, seatSort } from '../../utils/format';
import { PlanDiagram } from './PlanDiagram';
import { analyseSeat } from './perspective';
import type { Auditorium } from './seatLayout';
import { seatSnapshot } from './snapshot';

export function SeatComparison({ auditorium, selected, statuses }: {
  auditorium: Auditorium;
  selected: string[];
  statuses: Record<string, SeatStatus>;
}) {
  const { compare, pickCompare, openCompare, setView } = useCinema();
  const [shots, setShots] = useState<Record<string, string>>({});
  const ids = compare ?? [];
  const all = auditorium.seats.map((s) => s.id).filter((id) => statuses[id] === 'available' || selected.includes(id) || ids.includes(id)).sort(seatSort);

  useEffect(() => {
    for (const id of compare ?? []) {
      if (shots[id]) continue;
      const url = seatSnapshot(auditorium, id);
      if (url) setShots((s) => ({ ...s, [id]: url }));
    }
  }, [compare, auditorium]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!compare) return null;

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/60 p-2 backdrop-blur-sm md:items-center md:p-6">
      <section className="panel max-h-full w-full max-w-3xl overflow-y-auto p-4 md:p-6" role="dialog" aria-label="Compare seats" data-testid="compare-panel">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl text-cream">Compare seats</h2>
            <p className="text-xs text-muted">Pick two seats. Estimates come from the 3D model, not from measurements of a real theatre.</p>
          </div>
          <button className="icon-btn" onClick={() => openCompare(null)} aria-label="Close comparison"><X size={18} /></button>
        </header>

        {selected.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {[...selected].sort(seatSort).map((id) => (
              <button key={id} className={`chip ${ids.includes(id) ? 'chip-on' : ''}`} onClick={() => pickCompare(id)}>{id}</button>
            ))}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          {[0, 1].map((slot) => {
            const seat = auditorium.byId.get(ids[slot] ?? '');
            const p = seat && analyseSeat(auditorium, seat);
            return (
              <article key={slot} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <label className="block text-[10px] uppercase tracking-wider text-muted">
                  Seat {slot + 1}
                  <select
                    className="field mt-1"
                    value={seat?.id ?? ''}
                    onChange={(e) => {
                      const next = [...ids];
                      next[slot] = e.target.value;
                      openCompare(next.filter(Boolean));
                    }}
                  >
                    <option value="" disabled>Choose…</option>
                    {all.map((id) => <option key={id} value={id}>{id}</option>)}
                  </select>
                </label>
                {seat && p ? (
                  <>
                    {shots[seat.id] && <img src={shots[seat.id]} alt={`Simulated view from seat ${seat.id}`} className="mt-3 aspect-[16/10] w-full rounded-lg object-cover" />}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs text-muted">{CATEGORY_META[seat.category].label} · {money(auditorium.config.prices[seat.category])}</span>
                      <RatingBadge rating={p.rating} />
                    </div>
                    <dl className="mt-2 space-y-1 text-xs">
                      {[
                        ['Screen distance', `${p.distance.toFixed(1)} m`],
                        ['Viewing angle', `${p.horizontalAngle.toFixed(0)}°`],
                        ['Off centre', `${Math.abs(p.offAxisAngle).toFixed(0)}°`],
                        ['Look-up angle', `${p.elevationAngle.toFixed(0)}°`],
                        ['Visibility (est.)', `${Math.floor(p.visibility.percent)}%`],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2 border-b border-white/5 pb-1">
                          <dt className="text-muted">{k}</dt>
                          <dd className="text-cream">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <PlanDiagram auditorium={auditorium} p={p} className="mx-auto mt-2 h-24 w-full" />
                    <button className="btn-ghost mt-2 w-full" onClick={() => { openCompare(null); setView({ kind: 'seat', seatId: seat.id }); }}>
                      <Eye size={14} /> Sit here
                    </button>
                  </>
                ) : (
                  <p className="py-10 text-center text-xs text-muted">Choose a seat to compare.</p>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
