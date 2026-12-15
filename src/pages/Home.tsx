import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Eye, Search } from 'lucide-react';
import { MovieCard } from '../components/movie/MovieCard';
import { MOVIES } from '../data/movies';
import { showtimesFor, upcomingDates } from '../data/showtimes';
import { artUrl } from '../utils/posterArt';
import type { Movie } from '../types';

const unique = (pick: (m: Movie) => string[]) => [...new Set(MOVIES.flatMap(pick))].sort();

/** The next show on sale, for the "try the auditorium" shortcut. */
function firstShow(movieId: string) {
  for (const date of upcomingDates()) {
    const show = showtimesFor(movieId, 'grand', date)[0];
    if (show) return show;
  }
}

export default function Home() {
  const featured = MOVIES.filter((m) => m.featured);
  const [slide, setSlide] = useState(0);
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('');
  const [language, setLanguage] = useState('');
  const [format, setFormat] = useState('');
  const hero = featured[slide];
  const demo = firstShow(hero.status === 'now' ? hero.id : featured[0].id);
  const step = (d: number) => setSlide((s) => (s + d + featured.length) % featured.length);

  useEffect(() => {
    const id = setInterval(() => step(1), 8000);
    return () => clearInterval(id);
  }, [slide]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtering = !!(query || genre || language || format);
  const matches = MOVIES.filter(
    (m) =>
      (!query || `${m.title} ${m.genres.join(' ')} ${m.cast.map((c) => c.name).join(' ')} ${m.director}`.toLowerCase().includes(query.toLowerCase())) &&
      (!genre || m.genres.includes(genre)) &&
      (!language || m.languages.includes(language)) &&
      (!format || m.formats.includes(format)),
  );

  const section = (title: string, movies: Movie[]) => (
    <section className="mx-auto max-w-6xl px-4 pt-12">
      <h2 className="mb-5 font-display text-4xl text-cream">{title}</h2>
      {movies.length ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {movies.map((m) => <MovieCard key={m.id} movie={m} />)}
        </div>
      ) : (
        <p className="text-muted">No films match. Clear a filter to see more.</p>
      )}
    </section>
  );

  return (
    <div className="pb-16">
      <section className="relative h-[68vh] min-h-[460px] overflow-hidden" aria-roledescription="carousel">
        <AnimatePresence>
          <motion.img key={hero.id} src={artUrl(hero, 1600, 800, false, 0.7)} alt="" className="absolute inset-0 h-full w-full object-cover object-[70%_center]" initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }} />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-end px-4 pb-14">
          <p className="text-xs uppercase tracking-[0.25em] text-amber">{hero.status === 'now' ? 'Now showing' : 'Coming soon'} · {hero.genres.join(' · ')}</p>
          <h1 className="mt-2 max-w-2xl font-display text-6xl leading-[0.95] text-cream md:text-8xl">{hero.title}</h1>
          <p className="mt-3 max-w-md text-cream/80">{hero.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {hero.status === 'now' && <Link to={`/movie/${hero.id}/theatres`} className="btn-primary">Book tickets</Link>}
            <Link to={`/movie/${hero.id}`} className="btn-ghost">Film details</Link>
            {demo && <Link to={`/cinema/${demo.id}`} className="btn-ghost"><Eye size={16} /> Try the 3D auditorium</Link>}
          </div>
          <div className="mt-6 flex items-center gap-2">
            <button className="icon-btn" onClick={() => step(-1)} aria-label="Previous film"><ChevronLeft size={16} /></button>
            <button className="icon-btn" onClick={() => step(1)} aria-label="Next film"><ChevronRight size={16} /></button>
            {featured.map((m, i) => (
              <button key={m.id} onClick={() => setSlide(i)} aria-label={`Show ${m.title}`} className={`h-1.5 rounded-full transition-all ${i === slide ? 'w-8 bg-amber' : 'w-3 bg-white/30'}`} />
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-6">
        <div className="flex flex-col gap-3 md:flex-row">
          <label className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="field !pl-9" placeholder="Search films, cast or director" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search films" />
          </label>
          <select className="field md:w-44" value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language">
            <option value="">All languages</option>
            {unique((m) => m.languages).map((l) => <option key={l}>{l}</option>)}
          </select>
          <select className="field md:w-40" value={format} onChange={(e) => setFormat(e.target.value)} aria-label="Format">
            <option value="">All formats</option>
            {unique((m) => m.formats).map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Categories">
          {['', ...unique((m) => m.genres)].map((g) => (
            <button key={g || 'all'} className={`chip ${genre === g ? 'chip-on' : ''}`} onClick={() => setGenre(g)}>{g || 'Everything'}</button>
          ))}
        </div>
      </div>

      {filtering ? (
        section(`Results (${matches.length})`, matches)
      ) : (
        <>
          {section('Now showing', MOVIES.filter((m) => m.status === 'now'))}
          {section('Trending', MOVIES.filter((m) => m.trending))}
          {section('Upcoming releases', MOVIES.filter((m) => m.status === 'upcoming'))}
        </>
      )}
    </div>
  );
}
