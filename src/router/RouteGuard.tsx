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
 * Redirects unauthenticated users on protected namespaces to the Sign In placeholder screen,
 * while preserving public driver demo accessibility.
 */
export function RouteGuard({ accessLevel, namespace }: RouteGuardProps) {
  const { authStatus } = useAuth();
  void namespace;

  if (accessLevel === 'protected' && authStatus === 'unauthenticated') {
    return <Navigate to={AUTH_ROUTES.SIGN_IN} replace />;
  }

  return <Outlet />;
}
