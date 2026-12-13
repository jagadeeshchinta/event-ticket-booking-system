import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, ShieldCheck, Sparkles, Ticket, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const user = await login(email, password);
        showToast(`Welcome back, ${user.name}!`, 'success');
      } else {
        const user = await register(name, email, password);
        showToast(`Account created! Welcome, ${user.name}.`, 'success');
      }
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(demoEmail, demoPassword);
      showToast(`Signed in as ${user.name} (${user.role})`, 'success');
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left Hero Column */}
        <section className="lg:col-span-7 space-y-8 pr-0 lg:pr-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Verified Live Event Ticketing</span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-violet-600 text-slate-950 shadow-glow">
                <Ticket className="h-6 w-6 stroke-[2.4]" />
              </div>
              <span className="font-display text-2xl font-bold tracking-tight text-white">
                Event<span className="text-amber-400">Horizon</span>
              </span>
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
              Unforgettable live moments,{' '}
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-violet-400 bg-clip-text text-transparent">
                booked in seconds.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Explore upcoming concerts, engineering summits, championship sports, and premier theatre.
              Real-time seat inventory, locked-in ticket pricing, and instant cancellation protection.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="glass-panel rounded-2xl p-4">
              <p className="font-mono text-xs uppercase tracking-wider text-amber-400">01 / Atomic</p>
              <p className="mt-1 font-display text-sm font-bold text-white">Guaranteed Seats</p>
              <p className="mt-1 text-xs text-slate-400">
                Transactional reservations eliminate double-booking or overselling.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <p className="font-mono text-xs uppercase tracking-wider text-violet-400">02 / Locked</p>
              <p className="mt-1 font-display text-sm font-bold text-white">Price Snapshot</p>
              <p className="mt-1 text-xs text-slate-400">
                Every ticket preserves exact checkout pricing on your digital pass.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <p className="font-mono text-xs uppercase tracking-wider text-emerald-400">03 / Flexible</p>
              <p className="mt-1 font-display text-sm font-bold text-white">One-Click Cancel</p>
              <p className="mt-1 text-xs text-slate-400">
                Cancel anytime before curtains rise and seats return immediately.
              </p>
            </div>
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="lg:col-span-5">
          <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="grid grid-cols-2 rounded-2xl border border-white/10 bg-slate-950/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-xl py-2.5 text-sm font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-2xl font-bold text-white">
                {mode === 'login' ? 'Welcome back' : 'Join EventHorizon'}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {mode === 'login'
                  ? 'Sign in to browse upcoming events and manage your passes.'
                  : 'Create a member account to start booking upcoming live events.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-300">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/80 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-300">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-slate-950/80 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-300">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-4 py-2.5 pr-11 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-sm font-bold text-slate-950 shadow-glow transition-all hover:from-amber-300 hover:to-amber-400 disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In to Dashboard'
                    : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-5">
              <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Quick Demo Access
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemoLogin('user@eventhorizon.dev', 'User@123')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 transition-colors"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Demo Member</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemoLogin('admin@eventhorizon.dev', 'Admin@123')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Demo Admin</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
