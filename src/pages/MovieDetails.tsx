import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Play, Star } from 'lucide-react';
import { getMovie } from '../data/movies';
import { TrailerTeaser } from '../features/movies/TrailerTeaser';
import { fullDate, runtime } from '../utils/format';
import { artUrl } from '../utils/posterArt';

export default function MovieDetails() {
  const movie = getMovie(useParams().movieId);
  const [teaser, setTeaser] = useState(false);
  if (!movie) return <Navigate to="/" replace />;

  return (
    <article>
      <div className="relative h-72 overflow-hidden md:h-96">
        <img src={artUrl(movie, 1600, 640, false)} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
      </div>
      <div className="relative mx-auto -mt-32 grid max-w-6xl gap-8 px-4 pb-16 md:grid-cols-[260px_1fr]">
        <img src={artUrl(movie, 400, 600)} alt={`${movie.title} poster`} className="mx-auto w-52 rounded-2xl shadow-2xl ring-1 ring-white/10 md:w-full" />
        <div>
          <h1 className="font-display text-5xl text-cream md:text-7xl">{movie.title}</h1>
          <p className="mt-1 text-amber">{movie.tagline}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>{movie.genres.join(' · ')}</span><span>{runtime(movie.runtime)}</span><span>{movie.certificate}</span>
            {movie.score ? <span className="flex items-center gap-1"><Star size={13} className="fill-amber text-amber" />{movie.score}/10 sample rating</span> : <span>Not yet rated</span>}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {movie.status === 'now' ? <Link to={`/movie/${movie.id}/theatres`} className="btn-primary">Book tickets</Link> : <span className="btn-ghost cursor-default">Booking opens nearer release</span>}
            <button className="btn-ghost" onClick={() => setTeaser(true)}><Play size={15} /> Watch teaser</button>
          </div>
          <h2 className="mt-8 font-display text-2xl text-cream">Storyline</h2>
          <p className="mt-1 max-w-2xl text-cream/80">{movie.storyline}</p>
          <dl className="mt-6 grid max-w-2xl grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            {[
              ['Release', fullDate(movie.releaseDate)],
              ['Languages', movie.languages.join(', ')],
              ['Formats', movie.formats.join(', ')],
              ['Director', movie.director],
            ].map(([k, v]) => (
              <div key={k}><dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt><dd className="text-cream">{v}</dd></div>
            ))}
          </dl>
          <h2 className="mt-8 font-display text-2xl text-cream">Cast</h2>
          <ul className="mt-2 flex flex-wrap gap-3">
            {movie.cast.map((c) => (
              <li key={c.name} className="panel px-4 py-2"><p className="text-sm text-cream">{c.name}</p><p className="text-xs text-muted">{c.role}</p></li>
            ))}
          </ul>
        </div>
      </div>
      {teaser && <TrailerTeaser movie={movie} onClose={() => setTeaser(false)} />}
    </article>
  );
}
