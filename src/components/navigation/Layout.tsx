import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { MapPin, Ticket } from 'lucide-react';
import { CITIES } from '../../data/cities';
import { useBooking } from '../../store/bookingStore';

export function Layout() {
  const { pathname } = useLocation();
  const { cityId, setCity } = useBooking();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2" aria-label="Vantage home">
            <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden><path d="M2 7h28L16 29z" fill="none" stroke="#f0b454" strokeWidth="2.4" /><path d="M8 11h16" stroke="#f4efe6" strokeWidth="3" /></svg>
            <span className="font-display text-2xl tracking-wide text-cream">Vantage</span>
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <label className="flex items-center gap-1 text-muted">
              <MapPin size={15} />
              <span className="sr-only">City</span>
              <select className="bg-transparent text-cream" value={cityId} onChange={(e) => setCity(e.target.value)}>
                {CITIES.map((c) => <option key={c.id} value={c.id} className="bg-ink">{c.name}</option>)}
              </select>
            </label>
            <NavLink to="/bookings" className="chip"><Ticket size={14} /><span className="hidden sm:inline">My bookings</span></NavLink>
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-white/5 px-4 py-8 text-center text-xs text-muted">
        Vantage is a demonstration. Films, venues, availability and prices are sample data; no payment is taken and no real seat is reserved.
      </footer>
    </div>
  );
}
