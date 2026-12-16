import { useState } from 'react';
import { ArrowLeftRight, Bell, Building2, User, Wallet } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { RoleActivationGate } from '@/src/app/RoleActivationGate';
import { RoleSwitcherModal } from '@/src/app/RoleSwitcherModal';
import {
  Avatar,
  Badge,
  Button,
  Container,
  IconButton,
  Logo,
} from '@/src/components';
import {
  BUSINESS_ROUTES,
  NOTIFICATION_ROUTES,
  ROUTE_NAMESPACES,
} from '@/src/constants/routes';
import { cn } from '@/src/utils/cn';

export function BusinessLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { customerProfile } = useAuth();
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  const isBusinessAlias = pathname.startsWith(ROUTE_NAMESPACES.BUSINESS_ALIAS);
  const dashboardPath = isBusinessAlias
    ? BUSINESS_ROUTES.ALIAS_DASHBOARD
    : BUSINESS_ROUTES.DASHBOARD;
  const earningsPath = isBusinessAlias
    ? BUSINESS_ROUTES.ALIAS_EARNINGS
    : BUSINESS_ROUTES.EARNINGS;
  const profilePath = isBusinessAlias
    ? BUSINESS_ROUTES.ALIAS_PROFILE
    : BUSINESS_ROUTES.PROFILE;

  const businessNavItems = [
    { label: 'Dashboard', path: dashboardPath, icon: Building2 },
    { label: 'Earnings', path: earningsPath, icon: Wallet },
    { label: 'Profile', path: profilePath, icon: User },
  ] as const;

  return (
    <div className="min-h-screen bg-[var(--spotza-warm-white)] text-[var(--spotza-text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]/95 backdrop-blur-md">
        <Container
          maxWidth="xl"
          className="flex h-14 items-center justify-between gap-3 md:h-16"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate(dashboardPath)}
              className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]"
              aria-label="SPOTZA Business Partner Dashboard"
            >
              <Logo size="sm" />
            </button>
            <Badge variant="info" showIcon={false} className="hidden sm:inline-flex">
              Business Partner
            </Badge>
          </div>

          <nav
            aria-label="Business partner navigation"
            className="hidden md:flex items-center gap-6"
          >
            {businessNavItems.map((item) => {
              const active = pathname === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative py-2 text-sm font-semibold transition-colors rounded-md px-1',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
                    active
                      ? 'text-[var(--spotza-deep-forest)]'
                      : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
                  )}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1 bottom-0 left-1 h-0.5 rounded-full bg-[var(--spotza-emerald)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <IconButton
              ariaLabel="Notifications Inbox"
              variant="ghost"
              size="sm"
              icon={<Bell className="h-4 w-4 text-[var(--spotza-deep-forest)]" />}
              onClick={() => navigate(NOTIFICATION_ROUTES.INBOX)}
            />
            <Button
              variant="outline"
              size="sm"
              leftIcon={
                <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
              }
              onClick={() => setIsRoleModalOpen(true)}
            >
              <span className="hidden min-[400px]:inline">Switch Role</span>
              <span className="min-[400px]:hidden">Role</span>
            </Button>
            <button
              type="button"
              onClick={() => navigate(profilePath)}
              aria-label="Open Business Profile"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]"
            >
              <Avatar name={customerProfile?.fullName ?? 'Partner'} size="sm" />
            </button>
          </div>
        </Container>
      </header>

      <main className="pb-24 md:pb-12">
        <RoleActivationGate
          requiredRole="business-partner"
          roleTitle="Business Partner"
        >
          <Outlet />
        </RoleActivationGate>
      </main>

      <nav
        aria-label="Business mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]/95 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-3 items-center px-4">
          {businessNavItems.map((item) => {
            const active = pathname === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold',
                  active
                    ? 'text-[var(--spotza-deep-forest)]'
                    : 'text-[var(--spotza-text-secondary)]'
                )}
              >
                <Icon
                  className={cn(
                    'h-5 w-5',
                    active && 'text-[var(--spotza-emerald)]'
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </div>
  );
}
