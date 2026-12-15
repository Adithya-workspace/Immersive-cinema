import type { SeatStatus } from '../types';

/** FNV-1a: a small stable hash so sample availability is the same on every load. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

/**
 * Sample (not live) availability. Neighbouring seats share a key so occupied
 * seats cluster in pairs, as real bookings tend to.
 */
export function sampleStatus(showtimeId: string, row: string, number: number): SeatStatus {
  if (hash(`${showtimeId}|u|${row}${number}`) % 100 < 3) return 'unavailable';
  if (hash(`${showtimeId}|o|${row}${Math.ceil(number / 2)}`) % 100 < 20) return 'occupied';
  return 'available';
}
