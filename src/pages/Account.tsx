import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMovie } from '../data/movies';
import { useBooking } from '../store/bookingStore';
import type { Booking } from '../types';
import { fetchBooking } from '../utils/api';
import { clock, longDate, money } from '../utils/format';
import { showFromId } from './BookingConfirmation';

export default function Account() {
  const { bookingRefs, name, email, setContact } = useBooking();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  useEffect(() => {
    Promise.allSettled(bookingRefs.map(fetchBooking)).then((r) => setBookings(r.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []))));
  }, [bookingRefs]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-5xl text-cream">Your account</h1>
      <p className="text-xs text-muted">Stored in this browser only. There is no sign-in in this demo.</p>
      <div className="panel mt-4 grid gap-3 p-4 sm:grid-cols-2">
        <label className="text-xs text-muted">Name<input className="field mt-1" value={name} onChange={(e) => setContact(e.target.value, email)} /></label>
        <label className="text-xs text-muted">Email<input className="field mt-1" type="email" value={email} onChange={(e) => setContact(name, e.target.value)} /></label>
      </div>
      <h2 className="mt-8 font-display text-3xl text-cream">My bookings</h2>
      {bookings === null ? <p className="text-muted">Loading…</p> : bookings.length === 0 ? (
        <p className="mt-2 text-muted">No bookings yet. <Link to="/" className="text-amber underline">Find a film</Link></p>
      ) : (
        <ul className="mt-3 space-y-2">
          {bookings.map((b) => {
            const show = showFromId(b.showtimeId);
            return (
              <li key={b.reference}>
                <Link to={`/booking/${b.reference}`} className="panel flex justify-between gap-3 p-4">
                  <span><span className="block text-cream">{getMovie(b.movieId)?.title}</span><span className="text-xs text-muted">{longDate(show.date)} · {clock(show.time)} · {b.seats.map((s) => s.id).join(', ')}</span></span>
                  <span className="text-right"><span className="block text-cream">{money(b.total)}</span><span className="font-mono text-xs text-amber">{b.reference}</span></span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
