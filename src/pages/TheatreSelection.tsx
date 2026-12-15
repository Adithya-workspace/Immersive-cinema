import { Link, Navigate, useParams } from 'react-router-dom';
import { LocateFixed, MapPin } from 'lucide-react';
import { getMovie } from '../data/movies';
import { sampleStatus } from '../data/availability';
import { showtimesFor, upcomingDates } from '../data/showtimes';
import { useNearbyTheatres } from '../features/theatres/useNearbyTheatres';
import { buildAuditorium } from '../features/cinema3d/seatLayout';
import { clock, longDate, money } from '../utils/format';

export default function TheatreSelection() {
  const movie = getMovie(useParams().movieId);
  const { city, theatres, locate, locating, message, fromUser } = useNearbyTheatres();
  if (!movie || movie.status !== 'now') return <Navigate to="/" replace />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="text-xs uppercase tracking-[0.25em] text-amber">{movie.title}</p>
      <h1 className="font-display text-5xl text-cream">Choose a theatre</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
        <button className="chip" onClick={locate} disabled={locating}><LocateFixed size={14} />{locating ? 'Locating…' : 'Use my location'}</button>
        <span>Sample venues around {city.name}. Change city from the top bar.</span>
        {message && <span role="status" className="text-cream">{message}</span>}
      </div>
      <ul className="mt-6 space-y-4">
        {theatres.map(({ theatre, km }) => {
          const dates = upcomingDates();
          const date = dates.find((d) => showtimesFor(movie.id, theatre.id, d).length) ?? dates[0];
          const shows = showtimesFor(movie.id, theatre.id, date);
          const aud = buildAuditorium(theatre);
          const prices = [...new Set(theatre.layout.rows)].map((c) => theatre.prices[c]);
          return (
            <li key={theatre.id} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-3xl text-cream">{theatre.name}</h2>
                  <p className="flex items-center gap-1 text-sm text-muted"><MapPin size={13} />{theatre.area}, {city.name} (demo address) · {km.toFixed(1)} km {fromUser ? 'from you' : 'from city centre'}</p>
                </div>
                <p className="text-sm text-cream">{money(Math.min(...prices))} – {money(Math.max(...prices))}</p>
              </div>
              <p className="mt-2 text-xs text-muted">{theatre.auditoriumName} · {theatre.formats.join(', ')} · {theatre.facilities.join(' · ')}</p>
              {shows.length ? (
                <>
                  <p className="mt-3 text-xs text-muted">{longDate(date)} · seats available (sample)</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {shows.map((s) => {
                      const free = aud.seats.filter((x) => sampleStatus(s.id, x.row, x.number) === 'available').length;
                      return (
                        <Link key={s.id} to={`/cinema/${s.id}`} className="chip flex-col !items-start !gap-0">
                          <span className="text-cream">{clock(s.time)} · {s.format}</span>
                          <span className="text-[10px] text-emerald-300">{free} of {aud.seats.length} free</span>
                        </Link>
                      );
                    })}
                  </div>
                  <Link to={`/movie/${movie.id}/theatres/${theatre.id}`} className="btn-primary mt-4">Dates and showtimes</Link>
                </>
              ) : (
                <p className="mt-3 text-sm text-orange-200">This film’s formats are not shown here.</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
