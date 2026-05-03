import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, useToast } from '../Hooks/index.js';
import { LoadingSpinner } from './loadingSpinner';
import { useEffect } from 'react';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading, restoring } = useAuth();
  const location = useLocation();
  const { toast } = useToast();

  useEffect(() => {
    if (!loading && !restoring && !isAuthenticated) {
      toast({
        title: 'Authentication required',
        description: 'Please log in to continue',
        variant: 'destructive',
      });
    }
  }, [loading, restoring, isAuthenticated, toast]);

  if (loading || restoring) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // If authenticated, render the protected component
  return children;
};

export default ProtectedRoute;
