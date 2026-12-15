import { describe, expect, it } from 'vitest';
import { THEATRES } from '../src/data/theatres';
import { buildAuditorium, eyePosition, type Vec3 } from '../src/features/cinema3d/seatLayout';
import { analyseSeat, groupSpread, screenInView, seatedFov } from '../src/features/cinema3d/perspective';
import { bezier, flyInPath, flyOutPath, hopPath, type Path } from '../src/features/cinema3d/CameraTransitions';
import { segmentHitsBox, segmentHitsSphere } from '../src/features/cinema3d/ScreenVisibility';

const grand = buildAuditorium(THEATRES[0]);
const seat = (id: string) => grand.byId.get(id)!;

describe.each(THEATRES)('layout of $name', (config) => {
  const aud = buildAuditorium(config);
  it('gives every seat a unique id and position', () => {
    expect(new Set(aud.seats.map((s) => s.id)).size).toBe(aud.seats.length);
    expect(new Set(aud.seats.map((s) => `${s.x.toFixed(3)},${s.z.toFixed(3)}`)).size).toBe(aud.seats.length);
  });
  it('fits inside the room with the screen below the ceiling', () => {
    expect(aud.seatSpan).toBeLessThan(config.room.width - 1.5);
    expect(config.screen.bottom + config.screen.height).toBeLessThan(config.room.height);
    for (const s of aud.seats) expect(eyePosition(s)[1]).toBeLessThan(config.room.height - 2);
  });
  it('derives a distinct eye point from each seat', () => {
    expect(new Set(aud.seats.map((s) => eyePosition(s).join())).size).toBe(aud.seats.length);
  });
});

describe('perspective', () => {
  it('differs between front, middle and back', () => {
    const [a, e, j] = ['A8', 'E8', 'J8'].map((id) => analyseSeat(grand, seat(id)));
    expect(a.distance).toBeLessThan(e.distance);
    expect(e.distance).toBeLessThan(j.distance);
    expect(a.horizontalAngle).toBeGreaterThan(e.horizontalAngle);
    expect(e.horizontalAngle).toBeGreaterThan(j.horizontalAngle);
    expect(a.elevationAngle).toBeGreaterThan(j.elevationAngle);
  });
  it('matches the closed-form angle on the centre line', () => {
    const p = analyseSeat(grand, seat('E8'));
    const [x, y, z] = p.eye;
    const half = grand.config.screen.width / 2;
    const dy = grand.screenCentre[1] - y;
    const u = [-half - x, dy, -z], v = [half - x, dy, -z];
    const cos = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v));
    expect(p.horizontalAngle).toBeCloseTo((Math.acos(cos) * 180) / Math.PI, 6);
  });
  it('mirrors left and right seats and rates side seats lower', () => {
    const l = analyseSeat(grand, seat('E1')), r = analyseSeat(grand, seat('E16')), c = analyseSeat(grand, seat('E8'));
    expect(l.offAxisAngle).toBeCloseTo(-r.offAxisAngle, 6);
    expect(Math.abs(l.offAxisAngle)).toBeGreaterThan(Math.abs(c.offAxisAngle));
    expect(l.score).toBeLessThan(c.score);
  });
  it('does not call every seat excellent', () => {
    const ratings = new Set(grand.seats.map((s) => analyseSeat(grand, s).rating));
    expect(ratings.size).toBeGreaterThanOrEqual(3);
    expect(analyseSeat(grand, seat('A1')).rating).toBe('Limited');
    expect(analyseSeat(grand, seat('E8')).rating).toBe('Excellent');
  });
  it('computes visibility from real occluders', () => {
    for (const s of grand.seats.filter((x) => x.row === 'A')) expect(analyseSeat(grand, s).visibility.percent).toBe(100);
    const all = grand.seats.map((s) => analyseSeat(grand, s).visibility.percent);
    expect(Math.min(...all)).toBeLessThan(100);
    expect(Math.min(...all)).toBeGreaterThan(50);
  });
  it('detects blocked and clear segments', () => {
    const box = { min: [-1, -1, 4] as Vec3, max: [1, 1, 6] as Vec3 };
    expect(segmentHitsBox([0, 0, 10], [0, 0, 0], box)).toBe(true);
    expect(segmentHitsBox([0, 3, 10], [0, 3, 0], box)).toBe(false);
    expect(segmentHitsSphere([0, 0, 10], [0, 0, 0], { c: [0, 0.05, 5], r: 0.1 })).toBe(true);
    expect(segmentHitsSphere([0, 0, 10], [0, 0, 0], { c: [0, 0.5, 5], r: 0.1 })).toBe(false);
  });
});

describe('screen in the preview camera', () => {
  it('fits on a desktop from the middle and is wider than a phone from the front', () => {
    expect(screenInView(grand, seat('E8'), 16 / 9).inFramePercent).toBe(100);
    const front = screenInView(grand, seat('A8'), 390 / 844);
    expect(front.inFramePercent).toBeLessThan(90);
    expect(front.widthPercent).toBeGreaterThan(100);
  });
  it('shows a middle seat whole on a phone held upright', () => {
    expect(screenInView(grand, seat('F8'), 390 / 844).inFramePercent).toBeGreaterThan(98);
    expect(seatedFov(16 / 9)).toBeLessThan(seatedFov(390 / 844));
  });
});

describe('group spread', () => {
  it('stays quiet for neighbours and warns when far apart', () => {
    expect(groupSpread(['D5', 'D6', 'D7', 'D8'].map(seat)).warning).toBeNull();
    expect(groupSpread(['A1', 'J16'].map(seat)).warning).toContain('A, J');
  });
});

describe.each(THEATRES)('camera paths in $name never clip', (config) => {
  const aud = buildAuditorium(config);
  const CLEAR = 0.07;
  const room = { height: config.room.height, halfWidth: config.room.width / 2, depth: aud.depth };

  /**
   * Is the camera inside a chair, a platform or a wall? Walls and ceiling are not
   * drawn while the camera is outside them (cut-away view), so for a start above
   * the ceiling the rule is: only drop below it inside the building.
   */
  function collision([x, y, z]: Vec3, destinationId: string, mustEnterFromAbove: boolean) {
    if (z < 0.3) return 'screen wall';
    if (mustEnterFromAbove && y < config.room.height - CLEAR && (Math.abs(x) > config.room.width / 2 - 0.2 || z > aud.depth - 0.2))
      return 'wall';
    const row = [...aud.rows].reverse().find((r) => r.z - 0.75 <= z);
    if (y < (row?.floorY ?? 0) + CLEAR) return 'floor';
    for (const s of aud.seats) {
      const own = s.id === destinationId;
      const zMin = own ? s.z + 0.18 : s.z - 0.45;
      if (Math.abs(x - s.x) < 0.33 + CLEAR / 2 && z > zMin - CLEAR && z < s.z + 0.45 + CLEAR && y < s.floorY + 1.2 + CLEAR && y > s.floorY) return s.id;
    }
    return null;
  }

  const check = (path: Path, ids: string[]) => {
    const fromAbove = Math.max(path[0][1], path[3][1]) > config.room.height;
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const p = bezier(path, t);
      const hit = collision(p, ids[0], fromAbove);
      if (hit && !(ids[1] && collision(p, ids[1], fromAbove) === null)) return `${ids.join('<-')} t=${t} hit ${hit}`;
    }
    return null;
  };

  it('flying in from several overview angles and back out', () => {
    const d = aud.depth;
    const starts: Vec3[] = [[0, 18, d + 6], [-14, 13, d], [14, 13, d], [0, 30, d / 2], [0, 9, d + 14]];
    const failures: string[] = [];
    for (const s of aud.seats)
      for (const from of starts) {
        const eye = eyePosition(s);
        const a = check(flyInPath(from, eye, room), [s.id]);
        const b = check(flyOutPath(eye, from, room), [s.id]);
        if (a) failures.push(a);
        if (b) failures.push(b);
      }
    expect(failures.slice(0, 5)).toEqual([]);
  });

  it('changing destination part-way through a flight', { timeout: 60_000 }, () => {
    const failures: string[] = [];
    const sample = aud.seats.filter((_, i) => i % 7 === 0);
    for (const a of sample) {
      const first = flyInPath([0, 18, aud.depth + 6], eyePosition(a), room);
      for (const t of [0.6, 0.75, 0.9]) {
        const mid = bezier(first, t);
        const inside = mid[1] < room.height - 0.3 && Math.abs(mid[0]) < room.halfWidth - 0.3 && mid[2] < room.depth - 0.3;
        if (!inside) continue;
        for (const b of sample) {
          const path = hopPath(mid, eyePosition(b), room);
          for (let i = 0; i <= 120; i++) {
            const p = bezier(path, i / 120);
            const hit = collision(p, b.id, true);
            if ((hit && !(collision(p, a.id, true) === null)) || p[1] > room.height) failures.push(`${a.id}@${t}->${b.id} ${hit}`);
          }
        }
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
  });

  it('hopping between any two seats', { timeout: 60_000 }, () => {
    const failures: string[] = [];
    const sample = aud.seats.filter((_, i) => i % 3 === 0);
    for (const a of sample)
      for (const b of sample) {
        if (a === b) continue;
        const hit = check(hopPath(eyePosition(a), eyePosition(b)), [b.id, a.id]);
        if (hit) failures.push(hit);
      }
    expect(failures.slice(0, 5)).toEqual([]);
  });
});
