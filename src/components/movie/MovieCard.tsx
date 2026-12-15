import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import type { Movie } from '../../types';
import { fullDate } from '../../utils/format';
import { artUrl } from '../../utils/posterArt';

export function MovieCard({ movie }: { movie: Movie }) {
  return (
    <motion.article layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -6 }} className="group flex flex-col">
      <Link to={`/movie/${movie.id}`} className="relative block overflow-hidden rounded-2xl ring-1 ring-white/10">
        <img src={artUrl(movie, 400, 600)} alt={`${movie.title} poster`} className="aspect-[2/3] w-full object-cover transition duration-500 group-hover:scale-105" />
        {movie.score && (
          <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-xs text-cream"><Star size={11} className="fill-amber text-amber" />{movie.score}</span>
        )}
      </Link>
      <h3 className="mt-3 font-display text-2xl leading-tight text-cream">{movie.title}</h3>
      <p className="text-xs text-muted">{movie.genres.join(' · ')} · {movie.certificate}</p>
      <p className="text-xs text-muted">{movie.languages.join(', ')}</p>
      <p className="mt-1 text-xs text-cream/70">{movie.status === 'now' ? `In cinemas since ${fullDate(movie.releaseDate)}` : `Releases ${fullDate(movie.releaseDate)}`}</p>
      <div className="mt-auto pt-3">
        {movie.status === 'now' ? (
          <Link className="btn-ghost w-full" to={`/movie/${movie.id}/theatres`}>Book tickets</Link>
        ) : (
          <Link className="btn-ghost w-full" to={`/movie/${movie.id}`}>View details</Link>
        )}
      </div>
    </motion.article>
  );
}
