import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { EventFormValues, EventItem } from '../types';
import { EVENT_CATEGORIES } from '../utils/categories';
import { toLocalDateTimeInputValue } from '../utils/format';

interface EventFormModalProps {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSubmit: (values: EventFormValues, editingId?: string) => Promise<void>;
}

const EMPTY_FORM: EventFormValues = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: toLocalDateTimeInputValue(),
  ticketPrice: 75,
  seatsAvailable: 100,
  description: '',
};

export function EventFormModal({ open, editingEvent, onClose, onSubmit }: EventFormModalProps) {
  const [form, setForm] = useState<EventFormValues>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEvent) {
      setForm({
        eventCode: editingEvent.eventCode,
        name: editingEvent.name,
        venue: editingEvent.venue,
        category: editingEvent.category,
        dateTime: toLocalDateTimeInputValue(editingEvent.dateTime),
        ticketPrice: editingEvent.ticketPrice,
        seatsAvailable: editingEvent.seatsAvailable,
        description: editingEvent.description ?? '',
      });
    } else {
      setForm({ ...EMPTY_FORM, dateTime: toLocalDateTimeInputValue() });
    }
  }, [open, editingEvent]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(form, editingEvent?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
    >
      <div className="glass-panel relative w-full max-w-xl rounded-2xl p-6 shadow-2xl my-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close event form"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 id="event-form-title" className="font-display text-2xl font-bold text-white">
          {editingEvent ? 'Edit Event Details' : 'Create New Event'}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          All event codes must be unique across the platform.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-code" className="block text-xs font-semibold text-slate-300">
                Event Code *
              </label>
              <input
                id="evt-code"
                required
                value={form.eventCode}
                onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                placeholder="CON-2026-09"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-category" className="block text-xs font-semibold text-slate-300">
                Category *
              </label>
              <select
                id="evt-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="block text-xs font-semibold text-slate-300">
              Event Name *
            </label>
            <input
              id="evt-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Solaris Electronic Live"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-venue" className="block text-xs font-semibold text-slate-300">
                Venue *
              </label>
              <input
                id="evt-venue"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Grand Dome Arena"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-datetime" className="block text-xs font-semibold text-slate-300">
                Date &amp; Time *
              </label>
              <input
                id="evt-datetime"
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="evt-price" className="block text-xs font-semibold text-slate-300">
                Ticket Price (USD) *
              </label>
              <input
                id="evt-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) => setForm({ ...form, ticketPrice: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-seats" className="block text-xs font-semibold text-slate-300">
                Available Seats *
              </label>
              <input
                id="evt-seats"
                type="number"
                min={0}
                step={1}
                required
                value={form.seatsAvailable}
                onChange={(e) => setForm({ ...form, seatsAvailable: Number.parseInt(e.target.value || '0', 10) })}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="evt-desc" className="block text-xs font-semibold text-slate-300">
              Description
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Share event highlights, seating notes, or schedule..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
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
              {submitting ? 'Saving...' : editingEvent ? 'Save Changes' : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
