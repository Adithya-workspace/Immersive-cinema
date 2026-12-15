import { create } from 'zustand';

export type CameraView = { kind: 'overview' } | { kind: 'map' } | { kind: 'seat'; seatId: string };
export type Quality = 'high' | 'balanced' | 'low';

interface CinemaState {
  view: CameraView;
  moving: boolean;
  hovered: string | null;
  compare: string[] | null;   // null = comparison closed
  fullHouse: boolean;
  sensitivity: number;
  quality: Quality;
  notice: string | null;
  setView: (view: CameraView) => void;
  setMoving: (moving: boolean) => void;
  setHovered: (id: string | null) => void;
  openCompare: (ids: string[] | null) => void;
  pickCompare: (id: string) => void;
  setFullHouse: (v: boolean) => void;
  setSensitivity: (v: number) => void;
  setQuality: (q: Quality) => void;
  notify: (text: string) => void;
}

const read = (key: string) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* private mode */ }
};

export function detectQuality(): Quality {
  const saved = read('vantage-quality');
  if (saved === 'high' || saved === 'balanced' || saved === 'low') return saved;
  if (typeof navigator === 'undefined') return 'balanced';
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  if (cores <= 4 && (mobile || memory <= 4)) return 'low';
  return mobile || cores <= 4 ? 'balanced' : 'high';
}

let noticeTimer: ReturnType<typeof setTimeout> | undefined;

export const useCinema = create<CinemaState>((set, get) => ({
  view: { kind: 'overview' },
  moving: false,
  hovered: null,
  compare: null,
  fullHouse: false,
  sensitivity: Number(read('vantage-sensitivity') ?? 1) || 1,
  quality: detectQuality(),
  notice: null,
  setView: (view) => set({ view, hovered: null }),
  setMoving: (moving) => set({ moving }),
  setHovered: (hovered) => set({ hovered }),
  openCompare: (compare) => set({ compare: compare?.slice(0, 2) ?? null }),
  pickCompare: (id) => {
    const current = get().compare ?? [];
    if (current.includes(id)) return set({ compare: current.filter((c) => c !== id) });
    set({ compare: [...current, id].slice(-2) });
  },
  setFullHouse: (fullHouse) => set({ fullHouse }),
  setSensitivity: (sensitivity) => { write('vantage-sensitivity', String(sensitivity)); set({ sensitivity }); },
  setQuality: (quality) => { write('vantage-quality', quality); set({ quality }); },
  notify: (notice) => {
    clearTimeout(noticeTimer);
    set({ notice });
    noticeTimer = setTimeout(() => set({ notice: null }), 2800);
  },
}));
