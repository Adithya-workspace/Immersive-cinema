import type { Booking, SeatStatus } from '../types';
import { CONVENIENCE_FEE_PER_TICKET, DEFAULT_MAX_SEATS } from '../data/auditoriumConfig';
import { parseShowtime } from '../data/showtimes';
import { getTheatre } from '../data/theatres';
import { buildAuditorium } from '../features/cinema3d/seatLayout';

/* Booking validation and pricing, shared by the Express server and the
 * standalone browser build so the two cannot drift apart. */

export type BookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; status: number; error: string; seats?: string[] };

export function prepareBooking(
  input: { showtimeId?: unknown; seatIds?: unknown; name?: unknown; email?: unknown },
  statusesFor: (showtimeId: string, theatreId: string) => Record<string, SeatStatus>,
  reference: string,
): BookingResult {
  const fail = (status: number, error: string, seats?: string[]): BookingResult => ({ ok: false, status, error, seats });
  const { showtimeId, seatIds, name, email } = input;
  const show = typeof showtimeId === 'string' ? parseShowtime(showtimeId) : undefined;
  if (!show) return fail(404, 'This showtime is no longer on sale.');
  const theatre = getTheatre(show.theatreId)!;
  const aud = buildAuditorium(theatre);
  const max = theatre.maxSeats ?? DEFAULT_MAX_SEATS;
  if (!Array.isArray(seatIds) || !seatIds.length || seatIds.length > max || new Set(seatIds).size !== seatIds.length || !seatIds.every((s) => aud.byId.has(s)))
    return fail(400, `Choose between 1 and ${max} valid seats.`);
  if (typeof name !== 'string' || !name.trim() || name.length > 80) return fail(400, 'Enter your name.');
  if (typeof email !== 'string' || email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return fail(400, 'Enter a valid email address.');

  const ids = seatIds as string[];
  const statuses = statusesFor(show.id, show.theatreId);
  const taken = ids.filter((s) => statuses[s] !== 'available');
  if (taken.length) return fail(409, `No longer available: ${taken.join(', ')}.`, taken);

  // Prices always come from the theatre config, never from the caller.
  const seats = ids.map((id) => {
    const category = aud.byId.get(id)!.category;
    return { id, category, price: theatre.prices[category] };
  });
  const fee = seats.length * CONVENIENCE_FEE_PER_TICKET;
  return {
    ok: true,
    booking: {
      reference,
      showtimeId: show.id, movieId: show.movieId, theatreId: show.theatreId,
      seats, fee, total: seats.reduce((a, s) => a + s.price, 0) + fee,
      name: name.trim(), email, createdAt: new Date().toISOString(),
    },
  };
}
