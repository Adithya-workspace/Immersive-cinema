import { CATEGORY_META } from '../../data/auditoriumConfig';
import { getMovie } from '../../data/movies';
import { getTheatre } from '../../data/theatres';
import type { Booking, Showtime } from '../../types';
import { clock, longDate, money } from '../../utils/format';

export function BookingSummary({ show, seats, fee, total }: { show: Showtime; seats: Booking['seats']; fee: number; total: number }) {
  const movie = getMovie(show.movieId)!;
  const theatre = getTheatre(show.theatreId)!;
  return (
    <div className="text-sm">
      <h2 className="font-display text-3xl text-cream">{movie.title}</h2>
      <p className="text-muted">{show.format} · {show.language} · {movie.certificate}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        {[['Theatre', theatre.name], ['Screen', theatre.auditoriumName], ['Date', longDate(show.date)], ['Showtime', clock(show.time)]].map(([k, v]) => (
          <div key={k}><dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt><dd className="text-cream">{v}</dd></div>
        ))}
      </dl>
      <ul className="mt-4 border-t border-white/10 pt-3">
        {seats.map((s) => (
          <li key={s.id} className="flex justify-between py-0.5"><span className="text-cream">Seat {s.id} <span className="text-muted">· {CATEGORY_META[s.category].label}</span></span><span className="text-cream">{money(s.price)}</span></li>
        ))}
        <li className="flex justify-between py-0.5 text-muted"><span>Convenience fee ({seats.length})</span><span>{money(fee)}</span></li>
      </ul>
      <p className="mt-2 flex justify-between border-t border-white/10 pt-3 text-lg font-semibold text-cream"><span>Total</span><span data-testid="summary-total">{money(total)}</span></p>
    </div>
  );
}
