import { Outlet } from 'react-router-dom';
import type { RouteAccessLevel, UserRoleNamespace } from '@/src/types/routing';

interface RouteGuardProps {
  accessLevel: RouteAccessLevel;
  namespace: UserRoleNamespace;
}

/**
 * Structural route boundary prepared for future authentication and role-based access control.
 * Authentication is intentionally not implemented in Structure 01.
 */
export function RouteGuard({ accessLevel, namespace }: RouteGuardProps) {
  void accessLevel;
  void namespace;

  return <Outlet />;
}
