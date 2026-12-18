import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

/** Protège une route : connexion obligatoire, et rôle précis si "role" est fourni. */
export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}
