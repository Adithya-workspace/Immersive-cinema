import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface BookingState {
  cityId: string;
  userPosition: { lat: number; lng: number } | null;
  showtimeId: string | null;
  seatIds: string[];
  name: string;
  email: string;
  bookingRefs: string[];
  setCity: (cityId: string, position?: { lat: number; lng: number } | null) => void;
  openShowtime: (showtimeId: string) => void;
  toggleSeat: (seatId: string, max: number) => 'added' | 'removed' | 'limit';
  removeSeats: (ids: string[]) => void;
  setContact: (name: string, email: string) => void;
  completeBooking: (ref: string) => void;
}

export const useBooking = create<BookingState>()(
  persist(
    (set, get) => ({
      cityId: 'hyderabad',
      userPosition: null,
      showtimeId: null,
      seatIds: [],
      name: '',
      email: '',
      bookingRefs: [],
      setCity: (cityId, position = null) => set({ cityId, userPosition: position }),
      // Seats belong to one showtime; switching showtime starts a fresh selection.
      openShowtime: (showtimeId) => {
        if (get().showtimeId !== showtimeId) set({ showtimeId, seatIds: [] });
      },
      toggleSeat: (seatId, max) => {
        const { seatIds } = get();
        if (seatIds.includes(seatId)) {
          set({ seatIds: seatIds.filter((s) => s !== seatId) });
          return 'removed';
        }
        if (seatIds.length >= max) return 'limit';
        set({ seatIds: [...seatIds, seatId] });
        return 'added';
      },
      removeSeats: (ids) => set({ seatIds: get().seatIds.filter((s) => !ids.includes(s)) }),
      setContact: (name, email) => set({ name, email }),
      completeBooking: (ref) => set({ bookingRefs: [ref, ...get().bookingRefs], seatIds: [] }),
    }),
    { name: 'vantage-booking' },
  ),
);
