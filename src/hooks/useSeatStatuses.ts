import { useCallback, useEffect, useState } from 'react';
import type { SeatStatus } from '../types';
import { sampleStatus } from '../data/availability';
import type { Auditorium } from '../features/cinema3d/seatLayout';
import { fetchSeats } from '../utils/api';

/** Availability for a showtime. Falls back to sample data if the server is down. */
export function useSeatStatuses(showtimeId: string | undefined, auditorium: Auditorium | undefined) {
  const [state, setState] = useState<{ statuses: Record<string, SeatStatus> | null; offline: boolean }>({ statuses: null, offline: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!showtimeId || !auditorium) return;
    let live = true;
    setState({ statuses: null, offline: false });
    fetchSeats(showtimeId)
      .then((r) => live && setState({ statuses: r.statuses, offline: false }))
      .catch(() => {
        if (!live) return;
        setState({
          offline: true,
          statuses: Object.fromEntries(auditorium.seats.map((s) => [s.id, sampleStatus(showtimeId, s.row, s.number)])),
        });
      });
    return () => { live = false; };
  }, [showtimeId, auditorium, attempt]);

  return { ...state, retry: useCallback(() => setAttempt((a) => a + 1), []) };
}
