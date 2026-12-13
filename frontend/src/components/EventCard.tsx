import { CalendarDays, Clock, MapPin, Ticket, Users } from 'lucide-react';
import type { EventItem } from '../types';
import { getCategoryTheme } from '../utils/categories';
import { formatCurrency, formatEventDate, formatEventTime, getTimeUntilLabel } from '../utils/format';
import { EventArtwork } from './EventArtwork';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const theme = getCategoryTheme(event.category);
  const { label: countdownLabel, isPast } = getTimeUntilLabel(event.dateTime);
  const isSoldOut = event.seatsAvailable <= 0;
  const isBookDisabled = isSoldOut || isPast;
  const isLowSeats = !isSoldOut && event.seatsAvailable <= 10;

  return (
    <article className="glass-card group flex flex-col overflow-hidden rounded-2xl">
      <div className="relative">
        <EventArtwork category={event.category} />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold backdrop-blur-md ${theme.badgeClass}`}
          >
            {theme.label}
          </span>
          <span className="rounded-lg border border-white/15 bg-slate-950/75 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-200 backdrop-blur-md">
            {event.eventCode}
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="rounded-md bg-slate-950/80 px-2 py-0.5 text-[11px] font-medium text-slate-300 backdrop-blur-sm">
            {countdownLabel}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
              isSoldOut
                ? 'bg-rose-500/25 text-rose-200 border border-rose-400/30'
                : isLowSeats
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                  : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
            }`}
          >
            <Users className="h-3 w-3" />
            {isSoldOut ? 'Sold Out' : `${event.seatsAvailable} seats left`}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-bold leading-snug text-white group-hover:text-amber-200 transition-colors">
          {event.name}
        </h3>

        <div className="mt-3 space-y-1.5 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-violet-400 shrink-0" />
              {formatEventDate(event.dateTime)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
              {formatEventTime(event.dateTime)}
            </span>
          </div>
        </div>

        {event.description && (
          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">
            {event.description}
          </p>
        )}

        <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-white/10">
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Ticket Price
            </span>
            <span className="font-display text-xl font-bold text-white">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <button
            type="button"
            disabled={isBookDisabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              isBookDisabled
                ? 'cursor-not-allowed border border-white/10 bg-slate-800/70 text-slate-500'
                : 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-glow hover:from-amber-300 hover:to-amber-400 active:scale-[0.98]'
            }`}
          >
            <Ticket className="h-4 w-4" />
            <span>{isSoldOut ? 'Sold Out' : isPast ? 'Event Started' : 'Book'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
