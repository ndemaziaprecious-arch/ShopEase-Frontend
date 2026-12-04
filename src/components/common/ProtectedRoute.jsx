import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ roles }) {
  const { isAuthenticated, loading, hasRole } = useAuth();
  const location = useLocation();
  if (loading) return <div className="page-shell"><div className="panel">Checking your session…</div></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles?.length && !hasRole(...roles)) return <Navigate to="/" replace />;
  return <Outlet />;
}
