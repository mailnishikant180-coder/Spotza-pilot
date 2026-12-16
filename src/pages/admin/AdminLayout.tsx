import { useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { useRole } from '@/src/app/RoleContext';
import { RoleSwitcherModal } from '@/src/app/RoleSwitcherModal';
import {
  Badge,
  Button,
  Container,
  IconButton,
  Logo,
} from '@/src/components';
import {
  ADMIN_ROUTES,
  AUTH_ROUTES,
  NOTIFICATION_ROUTES,
} from '@/src/constants/routes';
import { cn } from '@/src/utils/cn';

const ADMIN_NAV_ITEMS = [
  {
    label: 'Control Centre',
    path: ADMIN_ROUTES.DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    label: 'Feature & Map Controls',
    path: ADMIN_ROUTES.FEATURES,
    icon: Sliders,
  },
] as const;

export function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { authUser, isLiveBackend, signOut } = useAuth();
  const { resetRoleSessionForFreshLaunch } = useRole();
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  const handleSignOut = async () => {
    resetRoleSessionForFreshLaunch();
    await signOut();
    navigate(AUTH_ROUTES.SIGN_IN);
  };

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
              onClick={() => navigate(ADMIN_ROUTES.DASHBOARD)}
              className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]"
              aria-label="SPOTZA Admin Control Centre"
            >
              <Logo size="sm" />
            </button>
            <Badge variant="success" className="hidden sm:inline-flex">
              Admin Console
            </Badge>
            <Badge variant="info" showIcon={false} className="hidden lg:inline-flex">
              {isLiveBackend ? 'Supabase Auth Active' : 'Demo Admin Preview'}
            </Badge>
          </div>

          <nav aria-label="Admin primary navigation" className="hidden md:flex items-center gap-6">
            {ADMIN_NAV_ITEMS.map((item) => {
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
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs font-medium text-[var(--spotza-text-secondary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
              {authUser?.email ?? 'admin@spotza.pilot'}
            </span>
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
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<LogOut className="h-4 w-4" />}
              onClick={() => void handleSignOut()}
              className="hidden sm:inline-flex"
            >
              Sign Out
            </Button>
          </div>
        </Container>

        {/* Mobile sub-navigation bar */}
        <div className="border-t border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-4 py-2 md:hidden">
          <nav aria-label="Admin mobile navigation" className="flex items-center gap-2 overflow-x-auto">
            {ADMIN_NAV_ITEMS.map((item) => {
              const active = pathname === item.path;
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]'
                      : 'text-[var(--spotza-text-secondary)] hover:bg-[var(--spotza-warm-white)]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="pb-12">
        <Outlet />
      </main>

      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </div>
  );
}
