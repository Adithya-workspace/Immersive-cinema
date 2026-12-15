import type { TheatreConfig } from '../types';

/*
 * Sample venues. They are fictional: names, positions, prices and availability
 * are demo data. Add a theatre by adding an object here — the 3D auditorium,
 * the 2D map, the sightline maths and the server all read from this config.
 */
export const THEATRES: TheatreConfig[] = [
  {
    id: 'grand',
    name: 'Vantage Grand',
    auditoriumId: 'grand-1',
    auditoriumName: 'Audi 1 · Grand Screen',
    area: 'Central District',
    offsetKm: { north: 1.8, east: -2.4 },
    screen: { width: 14, height: 5.86, bottom: 1.3 },
    room: { width: 18, height: 10.2, rearGap: 2.2 },
    layout: {
      rows: ['standard', 'standard', 'standard', 'premium', 'premium', 'premium', 'premium', 'recliner', 'recliner', 'vip'],
      blocks: [4, 8, 4],
      seatSpacing: 0.68,
      aisleWidth: 1.25,
      firstRowZ: 7,
      rise: 0.28,
      pitch: { standard: 1.2, premium: 1.3, recliner: 1.65, vip: 1.8 },
    },
    prices: { standard: 180, premium: 260, recliner: 420, vip: 550 },
    lighting: { ambient: 0.55, accent: '#ffb25c', wall: '#2a1418', screenGlow: 3.2 },
    formats: ['2D', '3D', 'Grand 4K'],
    facilities: ['Recliners', 'Wheelchair access', 'Parking', 'Café', 'Immersive audio'],
    maxSeats: 8,
  },
  {
    id: 'studio',
    name: 'Vantage Studio',
    auditoriumId: 'studio-2',
    auditoriumName: 'Audi 2 · Studio',
    area: 'Lakeside',
    offsetKm: { north: -4.1, east: 3.6 },
    screen: { width: 10, height: 4.19, bottom: 1.35 },
    room: { width: 13.5, height: 8.6, rearGap: 2 },
    layout: {
      rows: ['standard', 'standard', 'premium', 'premium', 'premium', 'recliner', 'recliner', 'vip'],
      blocks: [6, 6],
      seatSpacing: 0.68,
      aisleWidth: 1.3,
      firstRowZ: 5.4,
      rise: 0.28,
      pitch: { standard: 1.2, premium: 1.3, recliner: 1.65, vip: 1.8 },
    },
    prices: { standard: 150, premium: 220, recliner: 360, vip: 480 },
    lighting: { ambient: 0.6, accent: '#7fb7ff', wall: '#14202b', screenGlow: 2.8 },
    formats: ['2D', '3D'],
    facilities: ['Recliners', 'Wheelchair access', 'Café'],
    maxSeats: 6,
  },
];

export const getTheatre = (id: string | undefined) => THEATRES.find((t) => t.id === id);
