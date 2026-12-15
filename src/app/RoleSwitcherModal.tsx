import { Building2, CarFront, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { useRole } from '@/src/app/RoleContext';
import { Alert, Badge, Button, Modal } from '@/src/components';
import {
  AUTH_ROUTES,
  DRIVER_ROUTES,
  ROUTE_NAMESPACES,
} from '@/src/constants/routes';
import type { UserRole } from '@/src/types/account';
import { cn } from '@/src/utils/cn';

export interface RoleSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ROLE_OPTIONS: ReadonlyArray<{
  role: UserRole;
  title: string;
  description: string;
  targetRoute: string;
  icon: typeof CarFront;
}> = [
  {
    role: 'driver',
    title: 'Driver',
    description: 'Find parking, manage saved vehicles, and preview bookings.',
    targetRoute: DRIVER_ROUTES.HOME,
    icon: CarFront,
  },
  {
    role: 'individual-owner',
    title: 'Individual Owner',
    description:
      'Manage residential or private parking spaces, bookings, and earnings.',
    targetRoute: ROUTE_NAMESPACES.INDIVIDUAL_OWNER,
    icon: Home,
  },
  {
    role: 'business-partner',
    title: 'Business Partner',
    description:
      'Manage multi-bay properties, commercial operations, and partner payouts.',
    targetRoute: ROUTE_NAMESPACES.BUSINESS_PARTNER,
    icon: Building2,
  },
];

export function RoleSwitcherModal({ isOpen, onClose }: RoleSwitcherModalProps) {
  const navigate = useNavigate();
  const {
    account,
    customerProfile,
    enabledRoles,
    pendingRoleRequests,
    isAuthenticated,
    requestRoleActivation,
  } = useAuth();
  const { activeRole, switchRole } = useRole();

  const handleSelectRole = (role: UserRole, targetRoute: string) => {
    if (!isAuthenticated && role !== 'driver') {
      onClose();
      navigate(AUTH_ROUTES.SIGN_IN);
      return;
    }

    if (isAuthenticated && !enabledRoles.includes(role)) {
      requestRoleActivation(role);
      return;
    }

    switchRole(role);
    onClose();
    navigate(targetRoute);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Switch SPOTZA Role"
      description={
        account
          ? `Single account (${customerProfile?.fullName ?? account.accountId}) — switching roles never signs you out.`
          : 'Switch between Driver, Individual Owner, and Business Partner.'
      }
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onClose();
              navigate(AUTH_ROUTES.ROLE_SELECTION);
            }}
          >
            Role Selection Screen
          </Button>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {!isAuthenticated && (
          <Alert variant="warning" title="Sign In Required for Owner Roles">
            Protected Individual Owner and Business Partner dashboards require
            an active authenticated session in Structure 07.
          </Alert>
        )}

        {ROLE_OPTIONS.map((option) => {
          const Icon = option.icon;
          const isCurrent = activeRole === option.role;
          const isEnabled =
            option.role === 'driver' || enabledRoles.includes(option.role);
          const isPending = pendingRoleRequests.includes(option.role);

          return (
            <button
              key={option.role}
              type="button"
              onClick={() => handleSelectRole(option.role, option.targetRoute)}
              className={cn(
                'flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
                isCurrent
                  ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)]/55'
                  : 'border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] hover:border-[var(--spotza-emerald)]/50'
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                    isCurrent
                      ? 'bg-[var(--spotza-emerald)] text-[var(--spotza-deep-forest)]'
                      : 'bg-[var(--spotza-deep-forest)]/8 text-[var(--spotza-deep-forest)]'
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                    {option.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
                    {isEnabled
                      ? option.description
                      : isPending
                        ? 'Role activation request prepared for Structure 07 verification.'
                        : 'Role not enabled yet — tap to prepare activation request.'}
                  </p>
                </div>
              </div>

              {isCurrent ? (
                <Badge variant="success" showIcon={false}>
                  Active
                </Badge>
              ) : isEnabled ? (
                <Badge variant="default" showIcon={false}>
                  Switch
                </Badge>
              ) : isPending ? (
                <Badge variant="warning" showIcon={false}>
                  Requested
                </Badge>
              ) : (
                <Badge variant="info" showIcon={false}>
                  Activate
                </Badge>
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
