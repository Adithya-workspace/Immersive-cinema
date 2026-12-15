import type { Showtime } from '../types';
import { getMovie } from './movies';
import { getTheatre } from './theatres';

const SLOTS: Record<string, string[]> = {
  grand: ['10:15', '13:40', '17:05', '20:30', '23:10'],
  studio: ['11:00', '14:30', '18:15', '21:45'],
};

export const toDateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const upcomingDates = (count = 6, from = new Date()) =>
  Array.from({ length: count }, (_, i) => toDateKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)));

export function showtimesFor(movieId: string, theatreId: string, date: string, now = new Date()): Showtime[] {
  const movie = getMovie(movieId);
  const theatre = getTheatre(theatreId);
  if (!movie || !theatre || movie.status !== 'now') return [];
  const formats = movie.formats.filter((f) => theatre.formats.includes(f));
  if (!formats.length) return [];
  return (SLOTS[theatreId] ?? SLOTS.grand)
    .map((time, i) => {
      const format = formats[i % formats.length];
      const language = movie.languages[i % movie.languages.length];
      return { id: [movieId, theatreId, date, time.replace(':', ''), format].join('~'), movieId, theatreId, date, time, format, language };
    })
    .filter((s) => new Date(`${s.date}T${s.time}:00`).getTime() > now.getTime());
}

/** Rebuilds a showtime from its id; returns undefined for anything not on the schedule. */
export function parseShowtime(id: string | undefined, now = new Date()): Showtime | undefined {
  if (!id) return undefined;
  const [movieId, theatreId, date] = id.split('~');
  if (!date || !upcomingDates(6, now).includes(date)) return undefined;
  return showtimesFor(movieId, theatreId, date, now).find((s) => s.id === id);
}
