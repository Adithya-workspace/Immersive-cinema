import type { Seat, TheatreConfig } from '../../types';
import { EYE_HEIGHT } from '../../data/auditoriumConfig';

export type Vec3 = [number, number, number];

export const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export interface RowInfo { label: string; z: number; floorY: number; pitch: number }

export interface Auditorium {
  config: TheatreConfig;
  seats: Seat[];
  rows: RowInfo[];
  byId: Map<string, Seat>;
  seatSpan: number;               // total width of the seating, aisles included
  aisleCentres: number[];         // x of the aisles between blocks
  depth: number;                  // screen plane to rear wall
  screenCentre: Vec3;
}

const cache = new Map<string, Auditorium>();

export function buildAuditorium(config: TheatreConfig): Auditorium {
  const hit = cache.get(config.id);
  if (hit) return hit;
  const { layout } = config;
  const count = layout.blocks.reduce((a, b) => a + b, 0);
  const seatSpan = count * layout.seatSpacing + (layout.blocks.length - 1) * layout.aisleWidth;

  const xs: number[] = [];
  const aisleCentres: number[] = [];
  let cursor = -seatSpan / 2;
  layout.blocks.forEach((size, b) => {
    for (let i = 0; i < size; i++) {
      xs.push(cursor + layout.seatSpacing / 2);
      cursor += layout.seatSpacing;
    }
    if (b < layout.blocks.length - 1) {
      aisleCentres.push(cursor + layout.aisleWidth / 2);
      cursor += layout.aisleWidth;
    }
  });

  const rows: RowInfo[] = [];
  let z = layout.firstRowZ;
  layout.rows.forEach((category, i) => {
    // A row's pitch is the clear space in front of it.
    if (i > 0) z += layout.pitch[category];
    rows.push({ label: ROW_LETTERS[i], z, floorY: i * layout.rise, pitch: layout.pitch[category] });
  });

  const seats: Seat[] = rows.flatMap((r, rowIndex) =>
    xs.map((x, i) => ({
      id: `${r.label}${i + 1}`, row: r.label, number: i + 1, rowIndex,
      category: layout.rows[rowIndex], x, floorY: r.floorY, z: r.z,
    })),
  );

  const result: Auditorium = {
    config, seats, rows, seatSpan, aisleCentres,
    byId: new Map(seats.map((s) => [s.id, s])),
    depth: z + config.room.rearGap,
    screenCentre: [0, config.screen.bottom + config.screen.height / 2, 0],
  };
  cache.set(config.id, result);
  return result;
}

/** Where a seated viewer's eyes are: derived from this seat's own coordinates. */
export const eyePosition = (seat: Seat): Vec3 => [seat.x, seat.floorY + EYE_HEIGHT[seat.category], seat.z + 0.04];

export const isRecliner = (seat: Pick<Seat, 'category'>) => seat.category === 'recliner' || seat.category === 'vip';
