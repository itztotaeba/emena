import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Heart, AlertCircle } from 'lucide-react';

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
    <div className="min-h-screen flex items-center justify-center bg-neutral-100 px-4 relative overflow-hidden">
      {/* Subtle botanical & neutral glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-primary-tint/70 blur-3xl" />
        <div className="absolute -bottom-24 right-1/4 h-96 w-96 rounded-full bg-neutral-200 blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative z-10">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-tint via-neutral-200 to-accent-tint border border-neutral-300 shadow-xs mb-4">
            <Heart size={24} className="text-primary fill-primary/15" strokeWidth={1.8} aria-hidden="true" />
          </div>
          <h1 className="font-editorial text-2xl font-semibold text-neutral-800">
            Wedding Planner
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Masuk ke atelier persiapan pernikahan kita
          </p>
        </div>

        <form onSubmit={handleSubmit} className="wedding-card rounded-2xl p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 text-sm text-danger-ink bg-danger-tint border border-danger/40 rounded-xl p-3"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/50 text-sm text-neutral-800 placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition"
              placeholder="email@contoh.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-neutral-200/50 text-sm text-neutral-800 placeholder-ink-subtle focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-xs"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
}
