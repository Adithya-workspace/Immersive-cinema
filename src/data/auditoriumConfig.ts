import type { SeatCategory } from '../types';

export const CATEGORY_META: Record<SeatCategory, { label: string; color: string; note: string }> = {
  standard: { label: 'Standard', color: '#3d5a8a', note: 'Front rows' },
  premium: { label: 'Premium', color: '#8e2436', note: 'Mid auditorium' },
  recliner: { label: 'Recliner', color: '#177069', note: 'Power recline, footrest' },
  vip: { label: 'VIP', color: '#6d3d8c', note: 'Back row, widest pitch' },
};

export const STATE_COLORS = {
  selected: '#ffc24d',
  occupied: '#242328',
  unavailable: '#77705f',
};

/** Default selection limit; a theatre can override it with `maxSeats`. */
export const DEFAULT_MAX_SEATS = 8;
export const CONVENIENCE_FEE_PER_TICKET = 35;

/** Eye height above the row platform for a seated adult (metres). */
export const EYE_HEIGHT: Record<SeatCategory, number> = {
  standard: 1.2,
  premium: 1.2,
  recliner: 1.17,
  vip: 1.17,
};

/**
 * Transparent, editable viewing-quality criteria. Angles are in degrees.
 * Each factor scores 3 (excellent) to 0 (limited); the overall rating is the
 * weakest of the factors, so one serious problem cannot be averaged away.
 */
export const VIEWING_CRITERIA = {
  /** Angle the screen width subtends at the eye: [excellent, good, moderate] ranges. */
  horizontal: [[40, 62], [34, 70], [28, 80]] as [number, number][],
  /** Upward angle to the top edge of the screen (maximum). */
  elevation: [26, 34, 40],
  /** Angle away from the screen's centre line (maximum). */
  offAxis: [12, 22, 33],
  /** Share of screen sample points with a clear ray, in percent (minimum). */
  visibility: [98, 93, 82],
};

/** Seats further apart than this (metres, floor plan) trigger a gentle warning. */
export const GROUP_SPREAD_WARNING_M = 3.5;
