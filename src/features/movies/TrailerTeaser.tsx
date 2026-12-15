import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { Movie } from '../../types';
import { drawArt, drawTitle } from '../../utils/posterArt';

/** An animated concept teaser drawn from the film's key art (the films are fictional). */
export function TrailerTeaser({ movie, onClose }: { movie: Movie; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    const cards = [movie.tagline, `${movie.director} directs`, movie.cast.map((c) => c.name).join(' · '), movie.title];
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, (now - start) / 1000); // the first frame can predate `start`
      const i = Math.min(cards.length - 1, Math.floor(t / 3));
      const local = i === cards.length - 1 ? t - i * 3 : t % 3;
      const zoom = 1 + local * 0.035;
      ctx.save();
      ctx.translate(640, 360);
      ctx.scale(zoom, zoom);
      ctx.translate(-640, -360);
      drawArt(ctx, 1280, 720, movie, t, [0.5, 0.3, 0.7, 0.5][i]);
      ctx.restore();
      ctx.globalAlpha = Math.min(1, local * 1.6);
      drawTitle(ctx, 1280, 720, cards[i], i === cards.length - 1 ? 'Coming to your seat' : '', 640, 600, i === cards.length - 1 ? 110 : 54, 'center');
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 1280, 60);
      ctx.fillRect(0, 660, 1280, 60);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', esc);
    };
  }, [movie, onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4" role="dialog" aria-label={`${movie.title} teaser`}>
      <div className="w-full max-w-4xl">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs text-muted">Concept teaser, generated from the key art</p>
          <button className="icon-btn" onClick={onClose} aria-label="Close teaser"><X size={18} /></button>
        </div>
        <canvas ref={ref} width={1280} height={720} className="w-full rounded-xl" />
      </div>
    </div>
  );
}
