import type { Booking, SeatStatus } from '../types';

export class ApiError extends Error {
  constructor(message: string, public status: number, public seats: string[] = []) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError('The booking server is not reachable.', 0);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new ApiError(body?.error ?? 'The booking server is not reachable.', res.status, body?.seats);
  return body as T;
}

/** The standalone build has no server: it keeps bookings in this browser. */
export const STANDALONE = import.meta.env.MODE === 'standalone' || import.meta.env.MODE === 'web';

export const fetchSeats = async (showtimeId: string) =>
  STANDALONE
    ? (await import('./localApi')).fetchSeats(showtimeId)
    : request<{ statuses: Record<string, SeatStatus> }>(`/api/showtimes/${encodeURIComponent(showtimeId)}/seats`);

export const createBooking = async (input: { showtimeId: string; seatIds: string[]; name: string; email: string }) =>
  STANDALONE
    ? (await import('./localApi')).createBooking(input)
    : request<Booking>('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });

export const fetchBooking = async (reference: string) =>
  STANDALONE ? (await import('./localApi')).fetchBooking(reference) : request<Booking>(`/api/bookings/${encodeURIComponent(reference)}`);
