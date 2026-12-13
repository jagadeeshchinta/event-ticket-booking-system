import { useCallback, useEffect, useMemo, useState } from 'react';
import { Armchair, Pencil, Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { EventFormModal } from '../components/EventFormModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { EventFormValues, EventItem } from '../types';
import { getCategoryTheme } from '../utils/categories';
import { formatCurrency, formatDateTimeFull } from '../utils/format';

export function AdminPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [includePast, setIncludePast] = useState(true);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.events.list(includePast);
      setEvents(res.events);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  }, [includePast, showToast]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      void loadEvents();
    }
  }, [user, loadEvents]);

  const metrics = useMemo(() => {
    const soldOutCount = events.filter((e) => e.seatsAvailable === 0).length;
    const totalSeats = events.reduce((sum, e) => sum + e.seatsAvailable, 0);
    return {
      totalEvents: events.length,
      soldOutCount,
      totalSeats,
    };
  }, [events]);

  if (user?.role !== 'ADMIN') {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-8">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-400" />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-400">
            This studio is restricted to administrators managing event inventory and seat capacity.
          </p>
        </div>
      </main>
    );
  }

  const handleSaveEvent = async (values: EventFormValues, editingId?: string) => {
    if (editingId) {
      const res = await api.events.update(editingId, values);
      setEvents((prev) => prev.map((e) => (e.id === editingId ? res.event : e)));
      showToast(`Updated "${res.event.name}"`, 'success');
    } else {
      const res = await api.events.create(values);
      setEvents((prev) =>
        [...prev, res.event].sort((a, b) => a.dateTime.localeCompare(b.dateTime)),
      );
      showToast(`Published "${res.event.name}"`, 'success');
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    const res = await api.events.addSeats(eventId, seats);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    showToast(`Added ${seats} seats to "${res.event.name}"`, 'success');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.events.remove(deleteTarget.id);
      setEvents((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.name}"`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete event', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-amber-400">
            <ShieldCheck className="h-4 w-4" />
            <span>Admin Control Plane</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Admin Studio
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Create events, adjust pricing or schedules, expand seat capacity, and retire listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => setIncludePast(e.target.checked)}
              className="rounded border-white/20 bg-slate-900 text-amber-400 focus:ring-amber-400"
            />
            <span>Include Past Events</span>
          </label>

          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-glow hover:from-amber-300 hover:to-amber-400"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Create Event</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5">
          <span className="text-xs text-slate-400">Managed Events</span>
          <p className="mt-1 font-display text-3xl font-bold text-white">{metrics.totalEvents}</p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <span className="text-xs text-slate-400">Total Seats Available</span>
          <p className="mt-1 font-display text-3xl font-bold text-emerald-300">
            {metrics.totalSeats.toLocaleString()}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <span className="text-xs text-slate-400">Sold-Out Events</span>
          <p className="mt-1 font-display text-3xl font-bold text-amber-300">
            {metrics.soldOutCount}
          </p>
        </div>
      </section>

      {/* Events Management Table */}
      <section className="glass-panel overflow-hidden rounded-2xl">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading event catalog...</div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-lg font-bold text-white">No events yet</p>
            <p className="mt-1 text-sm text-slate-400">
              Click &ldquo;Create Event&rdquo; to publish your first event.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-xs font-mono uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-5 py-3.5">Event &amp; Venue</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Date &amp; Time</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5">Seats</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {events.map((evt) => {
                  const isPast = new Date(evt.dateTime).getTime() <= Date.now();
                  const theme = getCategoryTheme(evt.category);

                  return (
                    <tr key={evt.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-amber-300 whitespace-nowrap">
                        {evt.eventCode}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-white">{evt.name}</div>
                        <div className="text-xs text-slate-400">{evt.venue}</div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${theme.badgeClass}`}
                        >
                          {theme.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-300 whitespace-nowrap">
                        <div>{formatDateTimeFull(evt.dateTime)}</div>
                        {isPast && (
                          <span className="mt-0.5 inline-block rounded bg-slate-700 px-1.5 py-0.5 text-[10px] text-slate-300">
                            Past
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs font-semibold text-white whitespace-nowrap">
                        {formatCurrency(evt.ticketPrice)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`font-mono text-xs font-bold ${
                            evt.seatsAvailable === 0
                              ? 'text-rose-400'
                              : evt.seatsAvailable <= 10
                                ? 'text-amber-300'
                                : 'text-emerald-300'
                          }`}
                        >
                          {evt.seatsAvailable}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSeatsEvent(evt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                          >
                            <Armchair className="h-3.5 w-3.5" />
                            <span>+ Seats</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingEvent(evt);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${evt.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(evt)}
                            aria-label={`Delete ${evt.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <EventFormModal
        open={formOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onConfirm={handleAddSeats}
      />

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl">
            <h2 className="font-display text-xl font-bold text-white">Delete Event?</h2>
            <p className="mt-2 text-sm text-slate-300">
              Are you sure you want to permanently remove{' '}
              <strong className="text-white">{deleteTarget.name}</strong> ({deleteTarget.eventCode})?
              This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="rounded-xl bg-rose-500 px-4 py-2 text-sm font-bold text-white hover:bg-rose-400 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
