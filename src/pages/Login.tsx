import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Heart, AlertCircle, ArrowRight } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error } = await signIn(email, password);
    setLoading(false);

    if (error) {
      setError(error);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen atelier-canvas flex items-center justify-center px-4 py-10 relative overflow-hidden">
      {/* Soft Botanical Lens Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-20 left-[12%] h-[380px] w-[380px] rounded-full border border-primary-border/45 bg-primary-tint/50 blur-2xl" />
        <div className="absolute -bottom-24 right-[10%] h-[400px] w-[400px] rounded-full border border-accent-border/45 bg-accent-tint/50 blur-2xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[540px] w-[540px] rounded-full border border-white/60 pointer-events-none" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md relative z-10"
      >
        <div className="liquid-glass rounded-[32px] p-7 sm:p-9 space-y-7">
          {/* Editorial Crest Header */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-primary-tint via-white to-accent-tint border border-white shadow-[0_8px_24px_-6px_rgba(30,71,44,0.18),inset_0_1px_0_rgba(255,255,255,0.98)]">
              <Heart size={22} className="text-primary fill-primary/15" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-accent-ink font-semibold">
                Mergers and acquisitions
              </p>
              <h1 className="font-editorial text-3xl font-semibold text-neutral-800 mt-1">
                Wedding <span className="font-serif-accent italic font-normal text-primary">Planner</span>
              </h1>
              <p className="text-sm text-ink-muted mt-1.5">
                Masuk dulu untuk melanjutkan rencana hari bahagia kita
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 text-sm text-danger-ink bg-danger-tint/85 backdrop-blur-xs border border-danger/35 rounded-2xl p-3.5"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="liquid-input w-full px-4 py-3 rounded-2xl text-sm placeholder-ink-subtle"
                placeholder="email@contoh.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="liquid-input w-full px-4 py-3 rounded-2xl text-sm placeholder-ink-subtle"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="liquid-btn-primary w-full py-3 px-5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{loading ? 'Memproses...' : 'Masuk'}</span>
              {!loading && <ArrowRight size={15} aria-hidden="true" />}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
