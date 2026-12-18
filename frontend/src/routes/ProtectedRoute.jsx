import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function getDashboardPathByRole(role) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'dealer') return '/dashboard/dealer';
  return '/dashboard/customer';
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center hero-dusk-bg text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-white/25 border-t-[#3898FF] animate-spin" />
          <p className="text-sm text-blue-100 tracking-wide">Verifying secure session...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  return children;
}
