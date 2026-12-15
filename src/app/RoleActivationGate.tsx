import { useState, type ReactNode } from 'react';
import { ArrowLeftRight, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/src/app/AuthContext';
import { RoleSwitcherModal } from '@/src/app/RoleSwitcherModal';
import { Alert, Badge, Button, Card, Container } from '@/src/components';
import type { UserRole } from '@/src/types/account';

interface RoleActivationGateProps {
  requiredRole: Exclude<UserRole, 'driver'>;
  roleTitle: string;
  children: ReactNode;
}

/**
 * Ensures an owner or business partner role is enabled on the current account
 * before rendering the role dashboard. When not enabled, provides an activation
 * request placeholder without inventing approval or verification.
 */
export function RoleActivationGate({
  requiredRole,
  roleTitle,
  children,
}: RoleActivationGateProps) {
  const {
    account,
    enabledRoles,
    pendingRoleRequests,
    requestRoleActivation,
  } = useAuth();
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  if (enabledRoles.includes(requiredRole)) {
    return <>{children}</>;
  }

  const isPending = pendingRoleRequests.includes(requiredRole);

  return (
    <Container maxWidth="md" className="space-y-6 py-10">
      <Alert variant="warning" title={`${roleTitle} Role Not Enabled Yet`}>
        Your account ({account?.accountId ?? 'pending'}) has not activated the{' '}
        {roleTitle} role yet. Role activation and verification connect to
        Structure 07.
      </Alert>

      <Card
        padding="lg"
        header={
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-extrabold text-[var(--spotza-deep-forest)]">
              Enable {roleTitle} Role
            </h1>
            <Badge variant={isPending ? 'warning' : 'default'} showIcon={false}>
              {isPending ? 'Activation Requested' : 'Not Enabled'}
            </Badge>
          </div>
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeftRight className="h-4 w-4 text-[var(--spotza-emerald)]" />}
              onClick={() => setIsRoleModalOpen(true)}
            >
              Switch Role
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={isPending}
              onClick={() => requestRoleActivation(requiredRole)}
            >
              {isPending
                ? 'Activation Request Prepared (Structure 07)'
                : `Request ${roleTitle} Role`}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-sm text-[var(--spotza-text-secondary)]">
          <p>
            One SPOTZA customer account supports Driver, Individual Owner, and
            Business Partner roles without creating separate accounts.
          </p>
          <p className="inline-flex items-center gap-2 text-xs">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-[var(--spotza-emerald)]"
              aria-hidden="true"
            />
            Role approval is not simulated here and will be verified in
            Structure 07.
          </p>
        </div>
      </Card>

      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </Container>
  );
}
