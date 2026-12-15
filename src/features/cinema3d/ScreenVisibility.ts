import type { Seat } from '../../types';
import { isRecliner, type Auditorium, type Vec3 } from './seatLayout';

/*
 * Screen visibility by ray casting. From the viewer's eye, one ray is cast to
 * each point of a grid on the screen and tested against the backrests and the
 * heads of average adults in every seat in front ("full house", the
 * conservative case). It is a model of this 3D auditorium, not a measurement
 * of a real one.
 */

export const HEAD = { radius: 0.11, height: 1.22, zOffset: 0.08 };

type Box = { min: Vec3; max: Vec3 };
type Sphere = { c: Vec3; r: number };

export function seatBackBox(s: Seat): Box {
  const rec = isRecliner(s);
  return {
    min: [s.x - 0.27, s.floorY, s.z + (rec ? 0.22 : 0.2)],
    max: [s.x + 0.27, s.floorY + 1.19, s.z + (rec ? 0.5 : 0.4)],
  };
}

export function segmentHitsBox(a: Vec3, b: Vec3, box: Box) {
  let t0 = 0;
  let t1 = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) {
      if (a[i] < box.min[i] || a[i] > box.max[i]) return false;
      continue;
    }
    let near = (box.min[i] - a[i]) / d;
    let far = (box.max[i] - a[i]) / d;
    if (near > far) [near, far] = [far, near];
    t0 = Math.max(t0, near);
    t1 = Math.min(t1, far);
    if (t0 > t1) return false;
  }
  return true;
}

export function segmentHitsSphere(a: Vec3, b: Vec3, s: Sphere) {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  const t = Math.max(0, Math.min(1, ((s.c[0] - a[0]) * d[0] + (s.c[1] - a[1]) * d[1] + (s.c[2] - a[2]) * d[2]) / len2));
  return (a[0] + d[0] * t - s.c[0]) ** 2 + (a[1] + d[1] * t - s.c[1]) ** 2 + (a[2] + d[2] * t - s.c[2]) ** 2 <= s.r ** 2;
}

export interface Visibility {
  percent: number;
  /** cells[row][col], row 0 = top of screen; true when that point is visible. */
  cells: boolean[][];
}

export function screenVisibility(aud: Auditorium, seat: Seat, eye: Vec3, cols = 32, rowsN = 16): Visibility {
  const { screen } = aud.config;
  const ahead = aud.seats.filter((s) => s.z < seat.z - 0.3);
  const boxes = ahead.map(seatBackBox);
  const heads: Sphere[] = ahead.map((s) => ({ c: [s.x, s.floorY + HEAD.height, s.z + HEAD.zOffset], r: HEAD.radius }));
  const cells: boolean[][] = [];
  let visible = 0;
  for (let r = 0; r < rowsN; r++) {
    const line: boolean[] = [];
    const y = screen.bottom + screen.height * (1 - (r + 0.5) / rowsN);
    for (let c = 0; c < cols; c++) {
      const point: Vec3 = [-screen.width / 2 + (screen.width * (c + 0.5)) / cols, y, 0];
      const blocked = boxes.some((b) => segmentHitsBox(eye, point, b)) || heads.some((h) => segmentHitsSphere(eye, point, h));
      line.push(!blocked);
      if (!blocked) visible++;
    }
    cells.push(line);
  }
  return { percent: (visible / (cols * rowsN)) * 100, cells };
}
