import { ShieldAlert } from 'lucide-react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { Alert, Button, Card, Container, LoadingState } from '@/src/components';
import { AUTH_ROUTES, PUBLIC_ROUTES } from '@/src/constants/routes';
import type { UserRole } from '@/src/types/account';
import type { RouteAccessLevel, UserRoleNamespace } from '@/src/types/routing';

interface RouteGuardProps {
  accessLevel: RouteAccessLevel;
  namespace: UserRoleNamespace;
  requiredRole?: UserRole;
}

/**
 * Frontend route authorization boundary aligned with Supabase Auth and RLS.
 * Waits for Supabase session restoration (`authStatus === 'checking'`) before
 * redirecting protected routes, and enforces required roles such as `'admin'`.
 */
export function RouteGuard({
  accessLevel,
  namespace,
  requiredRole,
}: RouteGuardProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { authStatus, isAuthLoading, enabledRoles } = useAuth();
  void namespace;

  if (accessLevel === 'protected' && isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--spotza-warm-white)] px-4">
        <div className="w-full max-w-md">
          <LoadingState label="Restoring your SPOTZA session..." />
        </div>
      </div>
    );
  }

  if (accessLevel === 'protected' && authStatus !== 'authenticated') {
    return (
      <Navigate
        to={AUTH_ROUTES.SIGN_IN}
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (
    accessLevel === 'protected' &&
    requiredRole &&
    !enabledRoles.includes(requiredRole)
  ) {
    return (
      <Container maxWidth="sm" className="py-16">
        <Card padding="lg">
          <div className="space-y-4">
            <Alert variant="error" title="Restricted Access (403)">
              This area requires the <strong>{requiredRole}</strong> role,
              which can only be granted by an authorized administrator.
            </Alert>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--spotza-text-secondary)]">
                <ShieldAlert className="h-4 w-4 text-[var(--spotza-emerald)]" />
                Enforced by PostgreSQL RLS
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(PUBLIC_ROUTES.HOME)}
                >
                  Return Home
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(AUTH_ROUTES.ROLE_SELECTION)}
                >
                  Return to Role Selection
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </Container>
    );
  }

  return <Outlet />;
}
