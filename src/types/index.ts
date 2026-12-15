export type SeatCategory = 'standard' | 'premium' | 'recliner' | 'vip';
export type SeatStatus = 'available' | 'occupied' | 'unavailable';

export interface Seat {
  id: string;            // "D5"
  row: string;
  number: number;        // 1..n, left to right as seen by the audience
  rowIndex: number;
  category: SeatCategory;
  x: number;             // metres, 0 = screen centre line
  floorY: number;        // height of the row's platform
  z: number;             // metres from the screen plane
}

export interface ScreenSpec {
  width: number;
  height: number;
  bottom: number;        // height of the lower edge above the front floor
}

export interface TheatreConfig {
  id: string;
  name: string;
  auditoriumId: string;
  auditoriumName: string;
  area: string;
  offsetKm: { north: number; east: number }; // sample position relative to a city centre
  screen: ScreenSpec;
  room: { width: number; height: number; rearGap: number };
  layout: {
    rows: SeatCategory[];   // front to back
    blocks: number[];       // seats per block, left to right
    seatSpacing: number;
    aisleWidth: number;
    firstRowZ: number;
    rise: number;           // platform step per row
    pitch: Record<SeatCategory, number>;
  };
  prices: Record<SeatCategory, number>;
  lighting: { ambient: number; accent: string; wall: string; screenGlow: number };
  formats: string[];
  facilities: string[];
  maxSeats: number;
}

export interface Movie {
  id: string;
  title: string;
  tagline: string;
  storyline: string;
  genres: string[];
  runtime: number;
  releaseDate: string;
  status: 'now' | 'upcoming';
  trending: boolean;
  featured: boolean;
  languages: string[];
  formats: string[];
  certificate: string;
  score: number | null;
  director: string;
  cast: { name: string; role: string }[];
  art: { kind: ArtKind; colors: [string, string, string] };
}

export type ArtKind = 'eclipse' | 'dunes' | 'city' | 'waves' | 'peaks' | 'orbit' | 'rain' | 'forest';

export interface Showtime {
  id: string;
  movieId: string;
  theatreId: string;
  date: string;          // YYYY-MM-DD
  time: string;          // HH:mm
  format: string;
  language: string;
}

export interface Booking {
  reference: string;
  showtimeId: string;
  movieId: string;
  theatreId: string;
  seats: { id: string; category: SeatCategory; price: number }[];
  fee: number;
  total: number;
  name: string;
  email: string;
  createdAt: string;
}
