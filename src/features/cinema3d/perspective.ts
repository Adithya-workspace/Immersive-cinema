import type { Seat } from '../../types';
import { VIEWING_CRITERIA, GROUP_SPREAD_WARNING_M } from '../../data/auditoriumConfig';
import { eyePosition, type Auditorium, type Vec3 } from './seatLayout';
import { screenVisibility, type Visibility } from './ScreenVisibility';

export const RATING_LABELS = ['Limited', 'Moderate', 'Good', 'Excellent'] as const;
export type Rating = (typeof RATING_LABELS)[number];

const DEG = 180 / Math.PI;
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);
export const angleBetween = (a: Vec3, b: Vec3) =>
  Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (len(a) * len(b))))) * DEG;

export interface Factor { key: string; label: string; value: string; score: number; detail: string }

export interface Perspective {
  eye: Vec3;
  distance: number;            // eye to screen centre, metres
  planeDistance: number;       // eye to screen plane, metres
  lateralOffset: number;       // signed, metres from the centre line
  horizontalAngle: number;     // angle subtended by the screen width
  verticalAngle: number;       // angle subtended by the screen height
  offAxisAngle: number;        // signed: negative = left of centre
  elevationAngle: number;      // up to the top edge
  visibility: Visibility;
  factors: Factor[];
  score: number;               // 0..3
  rating: Rating;
  visibilityRating: Rating;
}

const scoreRange = (v: number, ranges: [number, number][]) => {
  const i = ranges.findIndex(([lo, hi]) => v >= lo && v <= hi);
  return i === -1 ? 0 : 3 - i;
};
const scoreMax = (v: number, limits: number[]) => {
  const i = limits.findIndex((l) => v <= l);
  return i === -1 ? 0 : 3 - i;
};
const scoreMin = (v: number, limits: number[]) => {
  const i = limits.findIndex((l) => v >= l);
  return i === -1 ? 0 : 3 - i;
};

const cache = new Map<string, Perspective>();

export function analyseSeat(aud: Auditorium, seat: Seat): Perspective {
  const key = `${aud.config.id}:${seat.id}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const { screen } = aud.config;
  const eye = eyePosition(seat);
  const [, cy] = aud.screenCentre;
  const top = screen.bottom + screen.height;
  const horizontalAngle = angleBetween(sub([-screen.width / 2, cy, 0], eye), sub([screen.width / 2, cy, 0], eye));
  const verticalAngle = angleBetween(sub([0, top, 0], eye), sub([0, screen.bottom, 0], eye));
  const offAxisAngle = Math.atan2(eye[0], eye[2]) * DEG;
  const elevationAngle = Math.atan2(top - eye[1], Math.hypot(eye[0], eye[2])) * DEG;
  const visibility = screenVisibility(aud, seat, eye);
  const c = VIEWING_CRITERIA;

  const factors: Factor[] = [
    {
      key: 'width', label: 'Screen width in view', value: `${horizontalAngle.toFixed(0)}°`,
      score: scoreRange(horizontalAngle, c.horizontal),
      detail: horizontalAngle > c.horizontal[0][1] ? 'Very large: expect head movement' : horizontalAngle < c.horizontal[0][0] ? 'Screen looks smaller from here' : 'Immersive without strain',
    },
    {
      key: 'tilt', label: 'Look-up to top edge', value: `${elevationAngle.toFixed(0)}°`,
      score: scoreMax(elevationAngle, c.elevation),
      detail: elevationAngle > c.elevation[0] ? 'You will tilt your head up' : 'Comfortable neck position',
    },
    {
      key: 'offaxis', label: 'Off centre', value: `${Math.abs(offAxisAngle).toFixed(0)}°`,
      score: scoreMax(Math.abs(offAxisAngle), c.offAxis),
      detail: Math.abs(offAxisAngle) > c.offAxis[0] ? `Viewed from the ${offAxisAngle < 0 ? 'left' : 'right'}` : 'Near the centre line',
    },
    {
      key: 'visibility', label: 'Unobstructed screen', value: `${Math.floor(visibility.percent)}%`,
      score: scoreMin(visibility.percent, c.visibility),
      detail: visibility.percent >= 99.9 ? 'No sample point blocked' : 'Heads or seat backs ahead may cover part',
    },
  ];
  const score = Math.min(...factors.map((f) => f.score));

  const result: Perspective = {
    eye,
    distance: len(sub(aud.screenCentre, eye)),
    planeDistance: eye[2],
    lateralOffset: eye[0],
    horizontalAngle, verticalAngle, offAxisAngle, elevationAngle, visibility, factors, score,
    rating: RATING_LABELS[score],
    visibilityRating: RATING_LABELS[scoreMin(visibility.percent, c.visibility)],
  };
  cache.set(key, result);
  return result;
}

export interface GroupSpread { maxDistance: number; rows: string[]; warning: string | null }

export function groupSpread(seats: Seat[]): GroupSpread {
  let maxDistance = 0;
  for (const a of seats) for (const b of seats) maxDistance = Math.max(maxDistance, Math.hypot(a.x - b.x, a.z - b.z));
  const rows = [...new Set(seats.map((s) => s.row))].sort();
  const warning =
    maxDistance > GROUP_SPREAD_WARNING_M
      ? `Your seats are up to ${maxDistance.toFixed(1)} m apart${rows.length > 1 ? ` across rows ${rows.join(', ')}` : ''}. You can still book them.`
      : null;
  return { maxDistance, rows, warning };
}

/** Vertical FOV for the seated view: keeps a natural horizontal field on narrow screens. */
export function seatedFov(aspect: number) {
  const vertical = 2 * Math.atan(Math.tan(84 / 2 / DEG) / aspect) * DEG;
  return Math.max(56, Math.min(100, vertical));
}

export interface InView {
  /** Screen width as a share of the preview's width (above 100 means wider than the view). */
  widthPercent: number;
  /** Share of the screen inside the preview when facing the screen centre. */
  inFramePercent: number;
}

/** Pinhole projection of the screen into the preview camera, facing the screen centre. */
export function screenInView(aud: Auditorium, seat: Seat, aspect: number): InView {
  const { width, height, bottom } = aud.config.screen;
  const eye = eyePosition(seat);
  const norm = (v: Vec3): Vec3 => [v[0] / len(v), v[1] / len(v), v[2] / len(v)];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const forward = norm(sub(aud.screenCentre, eye));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const tanV = Math.tan(seatedFov(aspect) / 2 / DEG);
  const project = (x: number, y: number) => {
    const d = sub([x, y, 0], eye);
    const z = dot(d, forward);
    return { x: dot(d, right) / (z * tanV * aspect), y: dot(d, up) / (z * tanV) };
  };

  const xs = [-1, 1].flatMap((side) => [bottom, bottom + height].map((y) => project((side * width) / 2, y).x));
  const cols = 64;
  const rows = 24;
  let inside = 0;
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const p = project(-width / 2 + (width * (c + 0.5)) / cols, bottom + (height * (r + 0.5)) / rows);
      if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1) inside++;
    }
  return { widthPercent: ((Math.max(...xs) - Math.min(...xs)) / 2) * 100, inFramePercent: (inside / (cols * rows)) * 100 };
}
