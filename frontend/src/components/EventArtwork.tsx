import { Music2, Mic2, Trophy, Theater, Sparkles } from 'lucide-react';
import { getCategoryTheme } from '../utils/categories';

export function EventArtwork({ category }: { category: string }) {
  const key = category.trim().toLowerCase();
  const theme = getCategoryTheme(category);

  const Icon =
    key === 'concert'
      ? Music2
      : key === 'conference'
        ? Mic2
        : key === 'sports'
          ? Trophy
          : key === 'theatre'
            ? Theater
            : Sparkles;

  return (
    <div className={`relative h-36 w-full overflow-hidden bg-gradient-to-br ${theme.gradient}`}>
      <svg
        className="absolute inset-0 h-full w-full opacity-35"
        viewBox="0 0 400 160"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${key}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="400" height="160" fill={`url(#grid-${key})`} />
        <path
          d="M0 120 Q 100 65 200 108 T 400 84 L 400 160 L 0 160 Z"
          fill="rgba(9, 10, 15, 0.45)"
        />
        <circle cx="330" cy="40" r="56" fill={theme.glowColor} fillOpacity="0.22" />
        <circle cx="70" cy="130" r="44" fill={theme.glowColor} fillOpacity="0.14" />
      </svg>

      <div className="relative flex h-full items-center justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-slate-950/50 backdrop-blur-md shadow-xl">
          <Icon className={`h-7 w-7 ${theme.accentText}`} />
        </div>
      </div>
    </div>
  );
}
