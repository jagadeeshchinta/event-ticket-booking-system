export interface CategoryTheme {
  label: string;
  gradient: string;
  badgeClass: string;
  accentText: string;
  glowColor: string;
}

const CATEGORY_MAP: Record<string, CategoryTheme> = {
  concert: {
    label: 'Concert',
    gradient: 'from-amber-500/30 via-rose-500/20 to-violet-600/30',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    accentText: 'text-amber-300',
    glowColor: '#f59e0b',
  },
  conference: {
    label: 'Conference',
    gradient: 'from-cyan-500/25 via-indigo-500/25 to-violet-600/30',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    accentText: 'text-cyan-300',
    glowColor: '#06b6d4',
  },
  sports: {
    label: 'Sports',
    gradient: 'from-emerald-500/25 via-teal-500/20 to-sky-600/30',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    accentText: 'text-emerald-300',
    glowColor: '#10b981',
  },
  theatre: {
    label: 'Theatre',
    gradient: 'from-fuchsia-500/25 via-purple-600/25 to-amber-500/20',
    badgeClass: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/30',
    accentText: 'text-fuchsia-300',
    glowColor: '#d946ef',
  },
};

const DEFAULT_THEME: CategoryTheme = {
  label: 'Live Event',
  gradient: 'from-violet-500/25 via-slate-700/30 to-amber-500/20',
  badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-400/30',
  accentText: 'text-violet-300',
  glowColor: '#8b5cf6',
};

export function getCategoryTheme(category: string): CategoryTheme {
  const key = category.trim().toLowerCase();
  return CATEGORY_MAP[key] ?? {
    ...DEFAULT_THEME,
    label: category.charAt(0).toUpperCase() + category.slice(1),
  };
}

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
