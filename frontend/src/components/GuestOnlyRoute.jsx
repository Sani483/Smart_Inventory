import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import AuthLoadingScreen from './AuthLoadingScreen.jsx';

function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default GuestOnlyRoute;
