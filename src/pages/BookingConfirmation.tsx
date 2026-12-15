import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { BookingSummary } from '../features/checkout/BookingSummary';
import type { Booking, Showtime } from '../types';
import { fetchBooking } from '../utils/api';

/** A stored booking keeps its showtime id, so it can be read back after the show. */
export function showFromId(id: string): Showtime {
  const [movieId, theatreId, date, t, format] = id.split('~');
  return { id, movieId, theatreId, date, time: `${t.slice(0, 2)}:${t.slice(2)}`, format, language: '' };
}

export default function BookingConfirmation() {
  const { reference = '' } = useParams();
  const [booking, setBooking] = useState<Booking>();
  const [error, setError] = useState('');
  useEffect(() => {
    fetchBooking(reference).then(setBooking).catch((e: Error) => setError(e.message));
  }, [reference]);

  if (error) return <div className="px-4 py-20 text-center"><p className="text-rose-300">{error}</p><Link to="/" className="btn-ghost mt-4">Back home</Link></div>;
  if (!booking) return <p className="px-4 py-20 text-center text-muted">Loading your booking…</p>;

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-400 text-ink"><Check size={32} /></motion.div>
      <h1 className="mt-4 text-center font-display text-4xl text-cream">Your demo booking is saved</h1>
      <p className="text-center text-xs text-muted">Not a valid cinema ticket. No payment was taken.</p>
      <motion.section initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="panel mt-6 overflow-hidden" data-testid="ticket">
        <div className="p-5">
          <p className="text-[11px] uppercase tracking-wider text-muted">Booking reference</p>
          <p className="font-mono text-2xl text-amber" data-testid="reference">{booking.reference}</p>
          <p className="mb-4 text-xs text-muted">{booking.name}</p>
          <BookingSummary show={showFromId(booking.showtimeId)} seats={booking.seats} fee={booking.fee} total={booking.total} />
        </div>
        <div className="flex h-12 items-stretch gap-[2px] border-t border-dashed border-white/20 bg-cream px-5 py-2" aria-hidden>
          {Array.from({ length: 70 }, (_, i) => <span key={i} className="bg-ink" style={{ width: (booking.reference.charCodeAt(i % booking.reference.length) * (i + 3)) % 4 + 1 }} />)}
        </div>
      </motion.section>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/bookings" className="btn-ghost">My bookings</Link>
        <Link to="/" className="btn-primary">Back home</Link>
      </div>
    </div>
  );
}
