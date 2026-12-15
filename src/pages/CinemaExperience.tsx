import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Columns2, Crosshair, Eye, LayoutGrid, Map as MapIcon, Rotate3d, Users, X } from 'lucide-react';
import { SeatLegend } from '../components/seat/SeatLegend';
import { CATEGORY_META, DEFAULT_MAX_SEATS } from '../data/auditoriumConfig';
import { getMovie } from '../data/movies';
import { parseShowtime } from '../data/showtimes';
import { getTheatre } from '../data/theatres';
import { groupSpread } from '../features/cinema3d/perspective';
import { SeatComparison } from '../features/cinema3d/SeatComparison';
import { SeatMap2D } from '../features/cinema3d/SeatMap2D';
import { SeatPerspective } from '../features/cinema3d/SeatPerspective';
import { buildAuditorium } from '../features/cinema3d/seatLayout';
import { useSeatStatuses } from '../hooks/useSeatStatuses';
import { useBooking } from '../store/bookingStore';
import { useCinema, type Quality } from '../store/cinemaStore';
import { clock, longDate, money, seatSort } from '../utils/format';

const Auditorium = lazy(() => import('../features/cinema3d/Auditorium'));

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function CinemaExperience() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();
  const [show] = useState(() => parseShowtime(showtimeId));
  const movie = getMovie(show?.movieId);
  const theatre = getTheatre(show?.theatreId);
  const auditorium = theatre && buildAuditorium(theatre);

  const { statuses, offline, retry } = useSeatStatuses(show?.id, auditorium);
  const { seatIds, toggleSeat, removeSeats, openShowtime } = useBooking();
  const { view, moving, hovered, notice, fullHouse, sensitivity, quality, setView, openCompare, setFullHouse, setSensitivity, setQuality, notify } = useCinema();

  const [webgl, setWebgl] = useState(hasWebGL);
  const [flat, setFlat] = useState(false);
  const [ready, setReady] = useState(false);
  const tooltip = useRef<HTMLDivElement>(null);
  const [tapped, setTapped] = useState<string | null>(null);

  useEffect(() => {
    if (!show) return;
    openShowtime(show.id);
    setView({ kind: 'overview' });
    openCompare(null);
  }, [show, openShowtime, setView, openCompare]);

  // Drop anything that was booked by someone else since it was picked.
  useEffect(() => {
    if (!statuses) return;
    const gone = useBooking.getState().seatIds.filter((id) => statuses[id] !== 'available');
    if (gone.length) {
      removeSeats(gone);
      notify(`${gone.join(', ')} is no longer available and was removed.`);
    }
  }, [statuses, removeSeats, notify]);

  const selected = [...seatIds].sort(seatSort);
  const maxSeats = theatre?.maxSeats ?? DEFAULT_MAX_SEATS;

  const toggle = useCallback(
    (id: string) => {
      const status = statuses?.[id];
      if (status !== 'available') {
        notify(`${id} is ${status === 'occupied' ? 'already occupied' : 'temporarily unavailable'}.`);
        return;
      }
      const result = toggleSeat(id, maxSeats);
      if (result === 'limit') notify(`You can select up to ${maxSeats} seats.`);
      setTapped(result === 'added' ? id : null);
    },
    [statuses, toggleSeat, maxSeats, notify],
  );

  const movePointer = useCallback((x: number, y: number) => {
    const el = tooltip.current;
    if (!el) return;
    el.style.left = `${Math.min(x + 16, window.innerWidth - 190)}px`;
    el.style.top = `${Math.max(y - 90, 70)}px`;
  }, []);

  if (!show || !movie || !theatre || !auditorium) return <Navigate to="/" replace />;

  const seats = selected.map((id) => auditorium.byId.get(id)).filter((s) => !!s);
  const total = seats.reduce((a, s) => a + theatre.prices[s.category], 0);
  const spread = groupSpread(seats);
  const previewSeat = view.kind === 'seat' ? auditorium.byId.get(view.seatId) : undefined;
  const infoSeat = auditorium.byId.get(hovered ?? tapped ?? '');
  const use2d = flat || !webgl;
  const inSeat = !!previewSeat && !use2d;

  const experience = (id: string) => {
    setFlat(false);
    setTapped(null);
    setView({ kind: 'seat', seatId: id });
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink" data-moving={moving} data-view={view.kind} data-testid="cinema">
      {webgl && statuses && (
        <div className={`absolute inset-0 ${flat ? 'invisible' : ''}`}>
          <SceneBoundary onError={() => setWebgl(false)}>
            <Suspense fallback={null}>
              <Auditorium auditorium={auditorium} movie={movie} statuses={statuses} selected={selected} onToggle={toggle} onPointer={movePointer} onReady={() => setReady(true)} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
      {use2d && statuses && (
        <div className="absolute inset-0 bg-ink pb-52 pt-20">
          {!webgl && <p className="px-4 text-center text-xs text-orange-200">3D view needs WebGL, which this browser does not provide. You can still pick seats and compare estimates here.</p>}
          <SeatMap2D auditorium={auditorium} statuses={statuses} selected={selected} onToggle={toggle} />
        </div>
      )}
      {!statuses || (webgl && !ready) ? (
        <div className="absolute inset-0 z-10 grid place-items-center bg-ink">
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-amber" />
            <p className="mt-3 text-sm text-muted">Preparing {theatre.auditoriumName}…</p>
          </div>
        </div>
      ) : null}

      {/* top bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-gradient-to-b from-black/80 to-transparent p-3 pb-6">
        <div className="pointer-events-auto flex min-w-0 items-center gap-3">
          <button className="icon-btn shrink-0" onClick={() => navigate(`/movie/${movie.id}/theatres/${theatre.id}`)} aria-label="Back to showtimes"><ArrowLeft size={18} /></button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl leading-tight text-cream">{movie.title}</h1>
            <p className="truncate text-[11px] text-muted">{theatre.name} · {longDate(show.date)} · {clock(show.time)} · {show.format}</p>
          </div>
        </div>
        {!inSeat && (
          <div className="pointer-events-auto flex shrink-0 gap-1.5">
            {webgl && (
              <>
                <button className="chip" onClick={() => { setFlat(!flat); setView({ kind: 'overview' }); }} aria-pressed={flat} aria-label={flat ? '3D view' : 'Seat map'}>
                  {flat ? <Rotate3d size={14} /> : <LayoutGrid size={14} />}<span className="hidden sm:inline">{flat ? '3D view' : 'Seat map'}</span>
                </button>
                {!flat && (
                  <button className={`chip ${view.kind === 'map' ? 'chip-on' : ''}`} onClick={() => setView({ kind: view.kind === 'map' ? 'overview' : 'map' })} aria-pressed={view.kind === 'map'} aria-label="Top view">
                    <MapIcon size={14} /><span className="hidden sm:inline">Top view</span>
                  </button>
                )}
              </>
            )}
            <button className="chip" onClick={() => openCompare(selected.slice(0, 2))} aria-label="Compare seats"><Columns2 size={14} /><span className="hidden sm:inline">Compare</span></button>
          </div>
        )}
      </header>

      {offline && (
        <div className="absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-lg bg-orange-950/90 px-3 py-2 text-center text-xs text-orange-100">
          Booking server unreachable: showing sample availability. <button className="underline" onClick={retry}>Retry</button>
        </div>
      )}

      {/* hover card */}
      <div ref={tooltip} className={`panel pointer-events-none fixed z-30 w-44 p-3 text-xs ${hovered && !inSeat && !use2d ? '' : 'hidden'}`} data-testid="seat-tooltip">
        {hovered && infoSeat && (
          <>
            <p className="text-xl font-semibold leading-none text-cream">{infoSeat.id}</p>
            <p className="mt-1 text-muted">Row {infoSeat.row} · Seat {infoSeat.number}</p>
            <p className="text-cream">{CATEGORY_META[infoSeat.category].label} · {money(theatre.prices[infoSeat.category])}</p>
            <p className={selected.includes(infoSeat.id) ? 'text-amber' : statuses?.[infoSeat.id] === 'available' ? 'text-emerald-300' : 'text-rose-300'}>
              {selected.includes(infoSeat.id) ? 'Selected' : statuses?.[infoSeat.id] === 'available' ? 'Available' : statuses?.[infoSeat.id] === 'occupied' ? 'Occupied' : 'Temporarily unavailable'}
            </p>
          </>
        )}
      </div>

      <AnimatePresence>
        {notice && (
          <motion.p role="status" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel absolute left-1/2 top-20 z-40 w-max max-w-[90vw] -translate-x-1/2 px-4 py-2 text-sm text-cream">
            {notice}
          </motion.p>
        )}
      </AnimatePresence>

      {!inSeat && spread.warning && (
        <p className="pointer-events-none absolute inset-x-3 top-16 z-20 roomy:top-auto roomy:bottom-[10.25rem] mx-auto w-fit rounded-lg bg-orange-950/90 px-3 py-1.5 text-center text-xs text-orange-100" data-testid="spread-warning">{spread.warning}</p>
      )}

      {/* seat-selection footer */}
      {!inSeat && statuses && (
        <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1.5 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-2 roomy:gap-2 roomy:p-3 roomy:pt-8">
          <SeatLegend theatre={theatre} />
          <div className="panel pointer-events-auto w-full max-w-3xl p-2.5 roomy:p-3">
            {seats.length === 0 ? (
              <p className="py-1 text-center text-sm text-muted">Tap a seat to select it. Drag to look around, scroll or pinch to zoom.</p>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] uppercase tracking-wider text-muted">{seats.length} seat{seats.length > 1 ? 's' : ''} selected</p>
                  <ul className="mt-1 flex gap-1.5 overflow-x-auto roomy:max-h-20 roomy:flex-wrap roomy:overflow-y-auto" data-testid="selected-seats">
                    {seats.map((s) => (
                      <li key={s.id} className="flex shrink-0 items-center gap-1 rounded-full bg-amber/15 py-0.5 pl-2.5 pr-1 text-xs text-amber">
                        <b>{s.id}</b> <span className="hidden text-muted roomy:inline">{CATEGORY_META[s.category].label} {money(theatre.prices[s.category])}</span>
                        <button onClick={() => toggle(s.id)} aria-label={`Remove seat ${s.id}`} className="rounded-full p-0.5 hover:bg-white/10"><X size={12} /></button>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-right"><span className="block text-[11px] text-muted">Tickets</span><span className="text-lg font-semibold text-cream" data-testid="total">{money(total)}</span></p>
                  <button className="btn-ghost" onClick={() => navigate('/checkout')} disabled={offline}>Book</button>
                  <button className="btn-primary whitespace-nowrap !px-4" onClick={() => experience(selected[0])} disabled={!webgl}><Eye size={16} /> Experience your view</button>
                </div>
              </div>
            )}
          </div>
        </footer>
      )}

      {/* seat view */}
      {inSeat && previewSeat && (
        <>
          <motion.div key="info" initial={{ opacity: 0 }} animate={{ opacity: moving ? 0 : 1 }} className={`absolute inset-x-2 top-16 z-20 md:inset-x-auto md:right-3 ${moving ? 'pointer-events-none' : ''}`}>
            <SeatPerspective key={auditorium.config.id} auditorium={auditorium} seat={previewSeat} />
          </motion.div>
          <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 bg-gradient-to-t from-black/85 to-transparent p-3 pt-8">
            <div className="panel pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto px-3 py-2" data-testid="group-switcher">
              <Users size={14} className="shrink-0 text-muted" />
              <span className="shrink-0 text-[11px] text-muted">{selected.includes(previewSeat.id) ? 'Your seats' : 'Previewing'}</span>
              {(selected.length ? selected : [previewSeat.id]).map((id) => (
                <button key={id} className={`chip shrink-0 ${id === previewSeat.id ? 'chip-on' : ''}`} aria-current={id === previewSeat.id} onClick={() => experience(id)}>{id}</button>
              ))}
              <span className="shrink-0 pl-1 text-sm font-semibold text-cream">{money(total)}</span>
            </div>
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 sm:gap-2">
              <button className="btn-primary !px-3 sm:!px-5" onClick={() => setView({ kind: 'overview' })}><ArrowLeft size={16} /> <span className="sm:hidden">Seats</span><span className="hidden sm:inline">Back to seat selection</span></button>
              <button className="chip" aria-label="Face screen" onClick={() => window.dispatchEvent(new Event('vantage:recentre'))}><Crosshair size={14} /><span className="hidden sm:inline">Face screen</span></button>
              <button className={`chip ${fullHouse ? 'chip-on' : ''}`} aria-pressed={fullHouse} onClick={() => setFullHouse(!fullHouse)}><Users size={14} className="hidden sm:block" /> Full house</button>
              <button className="chip" aria-label="Compare seats" onClick={() => openCompare(selected.length > 1 ? selected.slice(0, 2) : [previewSeat.id])}><Columns2 size={14} /><span className="hidden sm:inline">Compare</span></button>
              <button className="chip" onClick={() => navigate('/checkout')} disabled={offline || !selected.length}>Book {selected.length || ''}</button>
              <label className="chip cursor-default !hidden sm:!inline-flex">Sensitivity
                <input type="range" min="0.4" max="2" step="0.1" value={sensitivity} onChange={(e) => setSensitivity(Number(e.target.value))} className="w-16 accent-amber" />
              </label>
            </div>
          </footer>
        </>
      )}

      {!inSeat && webgl && !flat && (
        <label className="absolute left-3 top-16 z-20 hidden items-center sm:flex gap-1 text-[11px] text-muted">
          Quality
          <select className="rounded border border-white/10 bg-black/60 px-1 py-0.5" value={quality} onChange={(e) => setQuality(e.target.value as Quality)}>
            <option value="high">High</option>
            <option value="balanced">Balanced</option>
            <option value="low">Low</option>
          </select>
        </label>
      )}

      <SeatComparison auditorium={auditorium} selected={selected} statuses={statuses ?? {}} />
      {!use2d && <Link to="/" className="sr-only">Vantage home</Link>}
    </div>
  );
}
