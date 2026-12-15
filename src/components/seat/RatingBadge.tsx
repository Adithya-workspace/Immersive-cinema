import type { Rating } from '../../features/cinema3d/perspective';

const STYLE: Record<Rating, string> = {
  Excellent: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30',
  Good: 'bg-lime-300/15 text-lime-200 ring-lime-300/30',
  Moderate: 'bg-orange-300/15 text-orange-200 ring-orange-300/30',
  Limited: 'bg-rose-400/15 text-rose-300 ring-rose-400/30',
};

export const RatingBadge = ({ rating }: { rating: Rating }) => (
  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${STYLE[rating]}`}>{rating}</span>
);
