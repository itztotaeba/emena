import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center atelier-canvas">
        <div className="liquid-glass px-6 py-4 rounded-full flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
          <span className="font-editorial text-base text-neutral-800">Menyiapkan Atelier...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
