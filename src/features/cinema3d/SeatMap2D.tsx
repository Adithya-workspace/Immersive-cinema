import type { SeatStatus } from '../../types';
import { CATEGORY_META, STATE_COLORS } from '../../data/auditoriumConfig';
import { money } from '../../utils/format';
import type { Auditorium } from './seatLayout';

/** Flat seat map: the keyboard-accessible layout and the fallback without WebGL. */
export function SeatMap2D({ auditorium, statuses, selected, onToggle }: {
  auditorium: Auditorium;
  statuses: Record<string, SeatStatus>;
  selected: string[];
  onToggle: (id: string) => void;
}) {
  const { layout, prices } = auditorium.config;
  const aisleAfter = new Set<number>();
  layout.blocks.slice(0, -1).reduce((n, size) => { aisleAfter.add(n + size); return n + size; }, 0);

  return (
    <div className="h-full overflow-auto px-1 py-6 sm:px-3" data-testid="seat-map-2d">
      <div className="mx-auto w-max min-w-full text-center">
        <div className="mx-auto mb-8 h-2 w-3/4 max-w-xl rounded-b-[100%] bg-cream/80" />
        <p className="-mt-6 mb-6 text-[10px] tracking-[0.3em] text-muted">SCREEN</p>
        {auditorium.rows.map((row) => (
          <div key={row.label} className="mb-1.5 flex items-center justify-center gap-0.5 sm:gap-1">
            <span className="w-3 text-xs text-muted sm:w-4">{row.label}</span>
            {auditorium.seats.filter((s) => s.row === row.label).map((s) => {
              const status = statuses[s.id] ?? 'available';
              const on = selected.includes(s.id);
              return (
                <button
                  key={s.id}
                  data-seat={s.id}
                  disabled={status !== 'available'}
                  aria-pressed={on}
                  aria-label={`Seat ${s.id}, ${CATEGORY_META[s.category].label}, ${money(prices[s.category])}, ${on ? 'selected' : status}`}
                  title={`${s.id} · ${CATEGORY_META[s.category].label} · ${money(prices[s.category])} · ${status}`}
                  onClick={() => onToggle(s.id)}
                  className={`h-[19px] w-[19px] rounded-t-md sm:h-7 sm:w-7 sm:rounded-t-lg rounded-b-sm text-[10px] font-medium transition hover:brightness-150 disabled:cursor-not-allowed disabled:hover:brightness-100 ${aisleAfter.has(s.number) ? 'mr-1.5 sm:mr-4' : ''} ${on ? 'text-black' : status === 'available' ? 'text-white' : 'text-white/30'}`}
                  style={{ background: on ? STATE_COLORS.selected : status === 'available' ? CATEGORY_META[s.category].color : status === 'occupied' ? STATE_COLORS.occupied : STATE_COLORS.unavailable }}
                >
                  {status === 'available' ? s.number : '×'}
                </button>
              );
            })}
            <span className="w-3 text-xs text-muted sm:w-4">{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
