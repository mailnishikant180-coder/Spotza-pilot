import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { AUTH_ROUTES } from '@/src/constants/routes';
import type { RouteAccessLevel, UserRoleNamespace } from '@/src/types/routing';

interface RouteGuardProps {
  accessLevel: RouteAccessLevel;
  namespace: UserRoleNamespace;
}

/**
 * Authentication-ready route boundary prepared for Structure 07.
 * Blocks protected Owner / Business Partner / Admin routes when session is not authenticated
 * (logged-out, new-customer, or expired), while keeping public driver demo accessible.
 */
export function RouteGuard({ accessLevel, namespace }: RouteGuardProps) {
  const { authStatus } = useAuth();
  void namespace;

  if (accessLevel === 'protected' && authStatus !== 'authenticated') {
    return <Navigate to={AUTH_ROUTES.SIGN_IN} replace />;
  }

  return <Outlet />;
}
