import { Navigate, Outlet } from 'react-router-dom';
import { loadSession } from '../utils/session';

export default function RequireAuth() {
  const session = loadSession();
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}
