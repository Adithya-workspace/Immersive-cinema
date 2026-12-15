import type { Booking, SeatStatus } from '../types';
import { sampleStatus } from '../data/availability';
import { parseShowtime } from '../data/showtimes';
import { getTheatre } from '../data/theatres';
import { buildAuditorium } from '../features/cinema3d/seatLayout';
import { ApiError } from './api';
import { prepareBooking } from './bookingRules';

const KEY = 'vantage-local-bookings';
let memory: Booking[] = []; // used when storage is blocked

const load = (): Booking[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? memory;
  } catch {
    return memory;
  }
};
const save = (all: Booking[]) => {
  memory = all;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* keep in memory */ }
};

function statusesFor(showtimeId: string, theatreId: string) {
  const booked = new Set(load().filter((b) => b.showtimeId === showtimeId).flatMap((b) => b.seats.map((s) => s.id)));
  return Object.fromEntries(
    buildAuditorium(getTheatre(theatreId)!).seats.map((s) => [s.id, booked.has(s.id) ? 'occupied' : sampleStatus(showtimeId, s.row, s.number)]),
  ) as Record<string, SeatStatus>;
}

export async function fetchSeats(showtimeId: string) {
  const show = parseShowtime(showtimeId);
  if (!show) throw new ApiError('This showtime is no longer on sale.', 404);
  return { statuses: statusesFor(show.id, show.theatreId) };
}

export async function createBooking(input: { showtimeId: string; seatIds: string[]; name: string; email: string }) {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const reference = `VG-${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  const result = prepareBooking(input, statusesFor, reference);
  if (!result.ok) throw new ApiError(result.error, result.status, result.seats);
  save([...load(), result.booking]);
  return result.booking;
}

export async function fetchBooking(reference: string) {
  const booking = load().find((b) => b.reference === reference);
  if (!booking) throw new ApiError('No booking with that reference.', 404);
  return booking;
}
