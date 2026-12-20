import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AuthRole, useAuth } from '../../context/AuthContext';

const LOGIN_ROUTE_BY_ROLE: Record<AuthRole, string> = {
  student: '/login/student',
  staff: '/login/staff',
  coe: '/login/coe',
};

interface ProtectedRouteProps {
  allowedRole: AuthRole;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRole, children }) => {
  const { session, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Verifying portal session...</p>
        </div>
      </div>
    );
  }

  if (!session || !profile) {
    return (
      <Navigate
        to={LOGIN_ROUTE_BY_ROLE[allowedRole]}
        replace
        state={{ from: location }}
      />
    );
  }

  if (!profile.active) {
    return <Navigate to={LOGIN_ROUTE_BY_ROLE[allowedRole]} replace />;
  }

  if (profile.role !== allowedRole) {
    return <Navigate to="/forbidden" replace />;
  }

  return <>{children}</>;
};
