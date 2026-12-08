import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';

export function ProtectedRoute() {
  const { user, loading, demo } = useAuth();
  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-ground text-sm text-muted">
        Memuat sesi…
      </div>
    );
  }
  if (!user && !demo) return <Navigate to="/login" replace />;
  return <Outlet />;
}
