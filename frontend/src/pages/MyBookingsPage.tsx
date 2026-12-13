import { useCallback, useEffect, useMemo, useState } from 'react';
import { Ban, CalendarDays, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { BookingItem } from '../types';
import { getCategoryTheme } from '../utils/categories';
import { formatCurrency, formatDateTimeFull } from '../utils/format';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.bookings.myBookings();
      setBookings(res.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      const res = await api.bookings.cancel(bookingId);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: res.booking.status,
                cancelledAt: res.booking.cancelledAt,
                event: { ...b.event, seatsAvailable: res.event.seatsAvailable },
              }
            : b,
        ),
      );
      setConfirmingId(null);
      showToast('Booking cancelled and seats returned to event inventory.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancellation failed', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const summary = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'confirmed');
    const cancelled = bookings.filter((b) => b.status === 'cancelled');
    const totalSpend = confirmed.reduce((sum, b) => sum + b.totalPrice, 0);
    const totalTickets = confirmed.reduce((sum, b) => sum + b.tickets, 0);
    return {
      confirmedCount: confirmed.length,
      cancelledCount: cancelled.length,
      totalSpend,
      totalTickets,
    };
  }, [bookings]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-amber-400">
            Digital Wallet
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            View your confirmed passes, price snapshots, and manage upcoming cancellations.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
        >
          <Ticket className="h-4 w-4 text-amber-400" />
          <span>Browse More Events</span>
        </Link>
      </div>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-slate-400">Confirmed Bookings</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-300">
            {summary.confirmedCount}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-slate-400">Active Tickets</span>
          <p className="mt-1 font-display text-2xl font-bold text-white">
            {summary.totalTickets}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-slate-400">Cancelled</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-300">
            {summary.cancelledCount}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-4">
          <span className="text-xs text-slate-400">Active Spend</span>
          <p className="mt-1 font-display text-2xl font-bold text-amber-300">
            {formatCurrency(summary.totalSpend)}
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/15 p-5 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
            <Ticket className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-white">No bookings yet</h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-400">
            Head over to the Discover page to reserve seats for concerts, conferences, sports, or
            theatre performances.
          </p>
          <Link
            to="/"
            className="mt-5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-glow hover:from-amber-300 hover:to-amber-400"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <section className="space-y-4" aria-label="Booking History">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.event.dateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;
            const theme = getCategoryTheme(booking.event.category);

            return (
              <article
                key={booking.id}
                className={`relative overflow-hidden rounded-2xl border transition-all ${
                  booking.status === 'cancelled'
                    ? 'border-white/10 bg-slate-900/50 opacity-80'
                    : 'border-white/15 bg-gradient-to-r from-[#151824] to-[#10121B] shadow-xl'
                }`}
              >
                <div className="flex flex-col md:flex-row">
                  {/* Main Pass Details */}
                  <div className="flex-1 p-5 sm:p-6 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${theme.badgeClass}`}
                      >
                        {theme.label}
                      </span>
                      <span className="rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                        {booking.event.eventCode}
                      </span>
                      {booking.status === 'confirmed' ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
                          <XCircle className="h-3.5 w-3.5" />
                          Cancelled
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-xl font-bold text-white">
                      {booking.event.name}
                    </h2>

                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-amber-400" />
                        {booking.event.venue}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-violet-400" />
                        Event: {formatDateTimeFull(booking.event.dateTime)}
                      </span>
                    </div>

                    <p className="font-mono text-[11px] text-slate-400">
                      Booked {formatDateTimeFull(booking.bookedAt)} • Ref #{booking.id.slice(0, 8)}
                      {booking.cancelledAt && ` • Cancelled ${formatDateTimeFull(booking.cancelledAt)}`}
                    </p>
                  </div>

                  {/* Perforated Stub Divider */}
                  <div className="ticket-perforation hidden md:flex w-6 flex-col items-center justify-center">
                    <div className="h-[75%] border-l border-dashed border-white/20" />
                  </div>

                  {/* Right Ticket Stub / Actions */}
                  <div className="flex flex-col justify-between gap-4 border-t border-dashed border-white/15 bg-black/20 p-5 sm:p-6 md:w-64 md:border-t-0">
                    <div className="flex items-center justify-between md:block">
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                        </span>
                        <span className="font-display text-2xl font-extrabold text-white">
                          {formatCurrency(booking.totalPrice)}
                        </span>
                      </div>
                    </div>

                    {canCancel ? (
                      confirmingId === booking.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={cancellingId === booking.id}
                            onClick={() => handleCancel(booking.id)}
                            className="flex-1 rounded-xl bg-rose-500 px-3 py-2 text-xs font-bold text-white hover:bg-rose-400 disabled:opacity-50"
                          >
                            {cancellingId === booking.id ? 'Cancelling...' : 'Confirm Cancel'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingId(null)}
                            className="rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(booking.id)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 transition-colors"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>Cancel</span>
                        </button>
                      )
                    ) : (
                      <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-center text-[11px] font-medium text-slate-400">
                        {booking.status === 'cancelled'
                          ? 'Cancellation completed'
                          : 'Event already started'}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
