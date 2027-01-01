import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { DEMO_MODE } from '@/services/api';
import { UserRole } from '@/types';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactElement;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    const loginPath = location.pathname.startsWith('/admin')
      ? '/admin/login'
      : '/login';
    return (
      <Navigate to={loginPath} state={{ from: location.pathname }} replace />
    );
  }

  // When VITE_DEMO_MODE=false (production), strictly enforce role matching
  if (!DEMO_MODE && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return children;
};
