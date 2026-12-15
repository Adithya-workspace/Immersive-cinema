import type { Vec3 } from './seatLayout';

/*
 * Pure camera-path maths, kept free of Three.js so every seat can be checked
 * for clipping in unit tests.
 */

export type Path = [Vec3, Vec3, Vec3, Vec3];

export function bezier([p0, p1, p2, p3]: Path, t: number): Vec3 {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [0, 1, 2].map((i) => a * p0[i] + b * p1[i] + c * p2[i] + d * p3[i]) as Vec3;
}

export interface RoomBounds { height: number; halfWidth: number; depth: number }

/**
 * Overview to seat: cross into the room above ceiling height (the cut-away),
 * come in over the chosen chair, then sit down into it.
 */
export function flyInPath(from: Vec3, eye: Vec3, room: RoomBounds): Path {
  const inside = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  return [
    from,
    [
      inside(from[0] * 0.15 + eye[0] * 0.85, 2 - room.halfWidth, room.halfWidth - 2),
      Math.max(from[1], room.height + 4),
      inside(from[2] * 0.15 + eye[2] * 0.85, 2, room.depth - 2),
    ],
    [eye[0], eye[1] + 4.2, eye[2] + 0.1],
    eye,
  ];
}

/** Seat to seat: stand up, travel above the rows, sit down again. */
export function hopPath(from: Vec3, to: Vec3, room?: RoomBounds): Path {
  const lift = 1.5 + Math.min(1, Math.hypot(to[0] - from[0], to[2] - from[2]) / 8);
  const highest = Math.max(from[1], to[1]);
  // Stay under the ceiling even when starting high up, mid-flight.
  const top = room ? Math.max(highest, Math.min(highest + lift, room.height - 0.4)) : highest + lift;
  return [from, [from[0], top, from[2]], [to[0], top, to[2]], to];
}

/** Seat back to overview: the fly-in in reverse. */
export function flyOutPath(eye: Vec3, to: Vec3, room: RoomBounds): Path {
  const p = flyInPath(to, eye, room);
  return [p[3], p[2], p[1], p[0]];
}
