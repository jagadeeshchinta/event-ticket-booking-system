import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { EventSearchParams } from '../types';
import { EVENT_CATEGORIES, getCategoryTheme } from '../utils/categories';

interface FilterBarProps {
  filters: EventSearchParams;
  onChange: (next: EventSearchParams) => void;
  onReset: () => void;
}

export function FilterBar({ filters, onChange, onReset }: FilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.venue ||
      (filters.category && filters.category !== 'all') ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice ||
      filters.maxPrice,
  );

  return (
    <section className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4" aria-label="Event search and filters">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.q ?? ''}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
            placeholder="Search by event name, venue, or event code..."
            aria-label="Search events"
            className="w-full rounded-xl border border-white/10 bg-slate-950/75 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:border-amber-400/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...filters, category: 'all' })}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
              !filters.category || filters.category === 'all'
                ? 'bg-amber-400 text-slate-950 shadow-glow'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            All
          </button>

          {EVENT_CATEGORIES.map((cat) => {
            const active = filters.category === cat;
            const theme = getCategoryTheme(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onChange({ ...filters, category: active ? 'all' : cat })}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow-glow'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {theme.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              showAdvanced
                ? 'border-violet-400/40 bg-violet-500/20 text-violet-200'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {showAdvanced && (
        <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-venue" className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) => onChange({ ...filters, venue: e.target.value })}
              placeholder="e.g. Austin, Arena"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-start-date" className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
              From Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2 text-xs text-white focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-end-date" className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
              To Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2 text-xs text-white focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-min-price" className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Min Price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              value={filters.minPrice ?? ''}
              onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
              placeholder="0"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Max Price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              value={filters.maxPrice ?? ''}
              onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
              placeholder="500"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>
        </div>
      )}
    </section>
  );
}
