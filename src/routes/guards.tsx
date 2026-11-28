import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingState } from '@/components/common/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types/database';

export function StaffGuard() {
  const { loading, isStaff, configured, session } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Checking session" />;
  if (!configured) return <Navigate to="/login" replace />;
  if (!session || !isStaff) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

export function RoleGuard({ roles }: { roles: UserRole[] }) {
  const { hasRole, isStaff } = useAuth();
  if (!isStaff || !hasRole(...roles)) {
    return <Navigate to="/admin" replace />;
  }
  return <Outlet />;
}
