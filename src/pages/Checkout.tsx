import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { CONVENIENCE_FEE_PER_TICKET } from '../data/auditoriumConfig';
import { parseShowtime } from '../data/showtimes';
import { getTheatre } from '../data/theatres';
import { BookingSummary } from '../features/checkout/BookingSummary';
import { buildAuditorium } from '../features/cinema3d/seatLayout';
import { useBooking } from '../store/bookingStore';
import { ApiError, createBooking } from '../utils/api';
import { seatSort } from '../utils/format';

export default function Checkout() {
  const { showtimeId, seatIds, name, email, setContact, completeBooking, removeSeats } = useBooking();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const done = useRef(false);
  const show = parseShowtime(showtimeId ?? undefined);
  if (done.current) return null;
  if (!show || !seatIds.length) return <Navigate to="/" replace />;

  const theatre = getTheatre(show.theatreId)!;
  const aud = buildAuditorium(theatre);
  const seats = [...seatIds].sort(seatSort).map((id) => {
    const category = aud.byId.get(id)!.category;
    return { id, category, price: theatre.prices[category] };
  });
  const fee = seats.length * CONVENIENCE_FEE_PER_TICKET;
  const total = seats.reduce((a, s) => a + s.price, 0) + fee;

  const pay = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const booking = await createBooking({ showtimeId: show.id, seatIds: seats.map((s) => s.id), name, email });
      done.current = true;
      navigate(`/booking/${booking.reference}`, { replace: true });
      completeBooking(booking.reference);
    } catch (err) {
      if (err instanceof ApiError && err.seats.length) removeSeats(err.seats);
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-6 px-4 py-10 md:grid-cols-2">
      <section className="panel p-5">
        <BookingSummary show={show} seats={seats} fee={fee} total={total} />
        <Link to={`/cinema/${show.id}`} className="btn-ghost mt-4 w-full">Change seats</Link>
      </section>
      <form onSubmit={pay} className="panel space-y-4 p-5">
        <h1 className="font-display text-3xl text-cream">Checkout</h1>
        <p className="rounded-lg bg-orange-950/60 p-3 text-xs text-orange-100">Simulated payment. No money moves, no card details are asked for and no real seat is reserved.</p>
        <label className="block text-xs text-muted">Name<input className="field mt-1" required maxLength={80} autoComplete="name" value={name} onChange={(e) => setContact(e.target.value, email)} /></label>
        <label className="block text-xs text-muted">Email<input className="field mt-1" type="email" required autoComplete="email" value={email} onChange={(e) => setContact(name, e.target.value)} /></label>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}><Lock size={15} />{busy ? 'Processing…' : 'Continue to payment (simulated)'}</button>
      </form>
    </div>
  );
}
