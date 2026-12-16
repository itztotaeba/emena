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
    <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] px-4 relative overflow-hidden">
      {/* Ambient soft wedding glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-[#F6E2E5]/45 blur-3xl" />
        <div className="absolute -bottom-24 right-1/4 h-96 w-96 rounded-full bg-[#F7F1E5]/70 blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative z-10">
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FDF4F5] via-[#FAF2EA] to-[#F4E6D8] border border-[#E8DEC8] shadow-xs mb-4">
            <Heart size={24} className="text-[#9E525E] fill-[#9E525E]/15" strokeWidth={1.8} aria-hidden="true" />
          </div>
          <h1 className="font-editorial text-2xl font-semibold text-[#241F1C]">
            Wedding Planner
          </h1>
          <p className="text-sm text-[#736A63] mt-1">
            Masuk ke atelier persiapan pernikahan kita
          </p>
        </div>

        <form onSubmit={handleSubmit} className="wedding-card rounded-2xl p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 text-sm text-[#9E525E] bg-[#FDF4F5] border border-[#F2D7DC] rounded-xl p-3">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#241F1C] mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD2C4] bg-[#FCFBF9] text-sm text-[#241F1C] placeholder-[#A89E94] focus:outline-none focus:ring-2 focus:ring-[#9E525E]/30 focus:border-[#9E525E] transition"
              placeholder="email@contoh.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-[#241F1C] mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD2C4] bg-[#FCFBF9] text-sm text-[#241F1C] placeholder-[#A89E94] focus:outline-none focus:ring-2 focus:ring-[#9E525E]/30 focus:border-[#9E525E] transition"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#9E525E] text-white text-sm font-medium hover:bg-[#7F3D48] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-xs"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
}
