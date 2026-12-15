import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { getMovie } from '../data/movies';
import { showtimesFor, upcomingDates } from '../data/showtimes';
import { getTheatre } from '../data/theatres';
import { clock, longDate } from '../utils/format';

export default function ShowtimeSelection() {
  const { movieId, theatreId } = useParams();
  const movie = getMovie(movieId);
  const theatre = getTheatre(theatreId);
  const dates = upcomingDates();
  const [date, setDate] = useState(() => dates.find((d) => movie && theatre && showtimesFor(movie.id, theatre.id, d).length) ?? dates[0]);
  if (!movie || !theatre) return <Navigate to="/" replace />;
  const shows = showtimesFor(movie.id, theatre.id, date);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="text-xs uppercase tracking-[0.25em] text-amber">{movie.title}</p>
      <h1 className="font-display text-5xl text-cream">{theatre.name}</h1>
      <p className="text-sm text-muted">{theatre.auditoriumName}</p>
      <h2 className="mt-8 text-sm text-muted">Date</h2>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {dates.map((d) => (
          <button key={d} className={`chip shrink-0 ${d === date ? 'chip-on' : ''}`} onClick={() => setDate(d)} aria-pressed={d === date}>{longDate(d)}</button>
        ))}
      </div>
      <h2 className="mt-6 text-sm text-muted">Showtime</h2>
      {shows.length ? (
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="showtimes">
          {shows.map((s) => (
            <Link key={s.id} to={`/cinema/${s.id}`} className="panel p-4 text-center transition hover:-translate-y-0.5 hover:border-amber/60">
              <span className="block font-display text-2xl text-cream">{clock(s.time)}</span>
              <span className="text-xs text-muted">{s.format} · {s.language}</span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-orange-200">No more shows on this date. Pick another day.</p>
      )}
      <p className="mt-8 text-xs text-muted">Choosing a time opens the 3D auditorium, where you can sit in any seat before you book.</p>
    </div>
  );
}
