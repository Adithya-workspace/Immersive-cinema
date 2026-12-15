import { lazy, Suspense } from 'react';
import { BrowserRouter, HashRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/navigation/Layout';
import Home from './pages/Home';
import MovieDetails from './pages/MovieDetails';
import TheatreSelection from './pages/TheatreSelection';
import ShowtimeSelection from './pages/ShowtimeSelection';
import Checkout from './pages/Checkout';
import BookingConfirmation from './pages/BookingConfirmation';
import Account from './pages/Account';
import { STANDALONE } from './utils/api';

// The standalone build has no server to resolve paths: opened from disk it routes
// by #hash; inside a hosted frame, where hash paths are not kept, in memory.
const Router = !STANDALONE || import.meta.env.MODE === 'web' ? BrowserRouter : location.protocol === 'file:' ? HashRouter : MemoryRouter;
const CinemaExperience = lazy(() => import('./pages/CinemaExperience'));

export default function App() {
  return (
    <Router>
      <Suspense fallback={<p className="p-10 text-center text-muted">Loading…</p>}>
        <Routes>
          <Route path="/cinema/:showtimeId" element={<CinemaExperience />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="/movie/:movieId" element={<MovieDetails />} />
            <Route path="/movie/:movieId/theatres" element={<TheatreSelection />} />
            <Route path="/movie/:movieId/theatres/:theatreId" element={<ShowtimeSelection />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/booking/:reference" element={<BookingConfirmation />} />
            <Route path="/bookings" element={<Account />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </Router>
  );
}
