import { CATEGORY_META, STATE_COLORS } from '../../data/auditoriumConfig';
import type { TheatreConfig } from '../../types';
import { money } from '../../utils/format';

export function SeatLegend({ theatre }: { theatre: TheatreConfig }) {
  const categories = [...new Set(theatre.layout.rows)];
  const items = [
    ...categories.map((c) => ({ color: CATEGORY_META[c].color, label: `${CATEGORY_META[c].label} ${money(theatre.prices[c])}`, mark: '' })),
    { color: STATE_COLORS.selected, label: 'Selected', mark: '' },
    { color: STATE_COLORS.occupied, label: 'Occupied', mark: '×' },
    { color: STATE_COLORS.unavailable, label: 'Unavailable', mark: '×' },
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-muted" aria-label="Seat legend">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="grid h-3 w-3 place-items-center rounded-[3px] text-[10px] leading-none text-white ring-1 ring-white/20" style={{ background: i.color }}>{i.mark}</span>
          {i.label}
        </li>
      ))}
    </ul>
  );
}
