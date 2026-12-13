import { useState, type FormEvent } from 'react';
import { CalendarDays, MapPin, Minus, Plus, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTimeFull } from '../utils/format';

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!event) return null;

  const maxSeats = event.seatsAvailable;
  const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;

  const handleAdjust = (next: number) => {
    setError(null);
    if (next < 1) {
      setTickets(1);
    } else if (next > maxSeats) {
      setTickets(maxSeats);
    } else {
      setTickets(next);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > maxSeats) {
      setError(`Please select a whole number between 1 and ${maxSeats}.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(event.id, tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="glass-panel relative w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
          aria-label="Close booking dialog"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 text-amber-400">
          <Ticket className="h-5 w-5" />
          <span className="font-mono text-xs uppercase tracking-widest">{event.eventCode}</span>
        </div>

        <h2 id="booking-modal-title" className="mt-2 font-display text-2xl font-bold text-white">
          Reserve Your Tickets
        </h2>

        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 space-y-2">
          <p className="font-semibold text-white">{event.name}</p>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <CalendarDays className="h-3.5 w-3.5 text-violet-400" />
            <span>{formatDateTimeFull(event.dateTime)}</span>
          </div>
          <div className="pt-1 text-xs font-medium text-emerald-300">
            {event.seatsAvailable} seat(s) currently available
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="ticket-quantity" className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Number of Tickets
            </label>

            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleAdjust(tickets - 1)}
                disabled={tickets <= 1}
                aria-label="Decrease tickets"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>

              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxSeats}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  if (Number.isNaN(val)) {
                    setTickets(1);
                  } else {
                    setTickets(val);
                  }
                }}
                className="h-11 w-full rounded-xl border border-white/15 bg-slate-950/70 text-center font-mono text-lg font-bold text-white focus:border-amber-400 focus:outline-none"
              />

              <button
                type="button"
                onClick={() => handleAdjust(tickets + 1)}
                disabled={tickets >= maxSeats}
                aria-label="Increase tickets"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {[1, 2, 4, 6].map(
                (preset) =>
                  preset <= maxSeats && (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleAdjust(preset)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                        tickets === preset
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                          : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {preset} {preset === 1 ? 'ticket' : 'tickets'}
                    </button>
                  ),
              )}
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 flex items-center justify-between">
            <div>
              <span className="block text-xs text-amber-200/80">
                {tickets} × {formatCurrency(event.ticketPrice)}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Total Amount
              </span>
            </div>
            <span className="font-display text-2xl font-extrabold text-white">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-glow hover:from-amber-300 hover:to-amber-400 disabled:opacity-50"
            >
              {submitting ? 'Confirming...' : `Confirm Booking (${formatCurrency(totalPrice)})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
