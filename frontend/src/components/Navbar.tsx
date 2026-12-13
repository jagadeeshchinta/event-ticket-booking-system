import { Calendar, LogOut, ShieldCheck, Sparkles, Ticket, User as UserIcon } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
      isActive
        ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30 shadow-sm'
        : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090A0F]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <NavLink to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-violet-600 text-slate-950 shadow-glow transition-transform group-hover:scale-105">
            <Ticket className="h-5 w-5 stroke-[2.4]" />
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Event<span className="text-amber-400">Horizon</span>
            </span>
            <span className="hidden sm:block text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400">
              Live Access Pass
            </span>
          </div>
        </NavLink>

        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Primary Navigation">
          <NavLink to="/" end className={navLinkClass}>
            <Sparkles className="h-4 w-4" />
            <span>Discover</span>
          </NavLink>
          <NavLink to="/bookings" className={navLinkClass}>
            <Calendar className="h-4 w-4" />
            <span>My Bookings</span>
          </NavLink>
          {user.role === 'ADMIN' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              <span>Admin Studio</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 text-slate-200">
              <UserIcon className="h-3.5 w-3.5" />
            </div>
            <div className="leading-tight">
              <div className="text-xs font-semibold text-white">{user.name}</div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                    user.role === 'ADMIN'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-violet-500/20 text-violet-300'
                  }`}
                >
                  {user.role}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition-all hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
