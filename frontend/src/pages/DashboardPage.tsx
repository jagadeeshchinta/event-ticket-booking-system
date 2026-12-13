import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarRange, Compass, Sparkles, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { FilterBar } from '../components/FilterBar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { EventItem, EventSearchParams } from '../types';
import { formatCurrency } from '../utils/format';

const INITIAL_FILTERS: EventSearchParams = {
  q: '',
  venue: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const hasFilters = useMemo(
    () =>
      Boolean(
        filters.q?.trim() ||
          filters.venue?.trim() ||
          (filters.category && filters.category !== 'all') ||
          filters.startDate ||
          filters.endDate ||
          filters.minPrice?.trim() ||
          filters.maxPrice?.trim(),
      ),
    [filters],
  );

  const loadEvents = useCallback(
    async (activeFilters: EventSearchParams, useSearchEndpoint: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res = useSearchEndpoint
          ? await api.events.search(activeFilters)
          : await api.events.list();
        setEvents(res.events);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to fetch events');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadEvents(filters, hasFilters);
    }, 180);
    return () => clearTimeout(timer);
  }, [filters, hasFilters, loadEvents]);

  const handleBookConfirm = async (eventId: string, tickets: number) => {
    const result = await api.events.book(eventId, tickets);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? result.event : e)));
    showToast(
      `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${result.event.name}!`,
      'success',
    );
  };

  const stats = useMemo(() => {
    const totalSeats = events.reduce((sum, e) => sum + e.seatsAvailable, 0);
    const minPrice =
      events.length > 0 ? Math.min(...events.map((e) => e.ticketPrice)) : 0;
    const categoryCount = new Set(events.map((e) => e.category.toLowerCase())).size;
    return { totalSeats, minPrice, categoryCount };
  }, [events]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#161926] via-[#11131C] to-[#0D0F17] p-5 sm:p-6 shadow-2xl">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-violet-600/15 blur-3xl" />

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Upcoming Live Experiences</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Discover your next front-row moment,{' '}
              <span className="text-amber-400">{user?.name.split(' ')[0]}</span>.
            </h1>
            <p className="text-sm text-slate-300">
              Browse curated concerts, conferences, sports finals, and theatre premieres with
              real-time seat availability.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/bookings"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <Ticket className="h-4 w-4 text-amber-400" />
              <span>View My Bookings</span>
            </Link>
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-glow hover:from-amber-300 hover:to-amber-400 transition-all"
              >
                <span>Open Admin Studio</span>
              </Link>
            )}
          </div>
        </div>

        <div className="relative mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
          <div className="rounded-xl bg-white/[0.03] px-3.5 py-2.5 border border-white/5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <CalendarRange className="h-3.5 w-3.5 text-amber-400" />
              <span>Upcoming Shows</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-bold text-white">{events.length}</p>
          </div>
          <div className="rounded-xl bg-white/[0.03] px-3.5 py-2.5 border border-white/5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Users className="h-3.5 w-3.5 text-emerald-400" />
              <span>Open Seats</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-bold text-white">
              {stats.totalSeats.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl bg-white/[0.03] px-3.5 py-2.5 border border-white/5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Compass className="h-3.5 w-3.5 text-violet-400" />
              <span>Categories</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-bold text-white">{stats.categoryCount}</p>
          </div>
          <div className="rounded-xl bg-white/[0.03] px-3.5 py-2.5 border border-white/5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Ticket className="h-3.5 w-3.5 text-cyan-400" />
              <span>Starting From</span>
            </div>
            <p className="mt-0.5 font-display text-xl font-bold text-white">
              {events.length > 0 ? formatCurrency(stats.minPrice) : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />

      {/* Events Grid */}
      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 p-5 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-slate-400">
            <Compass className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-white">No matching upcoming events</h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-400">
            Try clearing your search filters or exploring a different category or date range.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => setFilters(INITIAL_FILTERS)}
              className="mt-5 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <section
          aria-label="Upcoming Events"
          className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {events.map((evt) => (
            <EventCard key={evt.id} event={evt} onBook={setSelectedEvent} />
          ))}
        </section>
      )}

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onConfirm={handleBookConfirm}
      />
    </main>
  );
}
