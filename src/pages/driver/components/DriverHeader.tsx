import { useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Building2, CarFront } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRole } from '@/src/app/RoleContext';
import {
  Avatar,
  Badge,
  Button,
  Container,
  IconButton,
  Logo,
  Modal,
} from '@/src/components';
import { DRIVER_ROUTES, ROUTE_NAMESPACES } from '@/src/constants/routes';
import { cn } from '@/src/utils/cn';
import { useDriverState } from '../context/DriverStateContext';

const DESKTOP_NAV_ITEMS = [
  { label: 'Explore', path: DRIVER_ROUTES.HOME },
  { label: 'Bookings', path: DRIVER_ROUTES.BOOKINGS },
  { label: 'Saved', path: DRIVER_ROUTES.SAVED },
  { label: 'Profile', path: DRIVER_ROUTES.PROFILE },
] as const;

export function DriverHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { activeRole, switchRole } = useRole();
  const { defaultVehicle, notify } = useDriverState();
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  const isSubPage =
    pathname.startsWith(DRIVER_ROUTES.SEARCH) ||
    pathname.startsWith('/driver/parking/') ||
    pathname.startsWith(DRIVER_ROUTES.VEHICLES);

  const isNavActive = (path: string) => {
    if (path === DRIVER_ROUTES.HOME) {
      return (
        pathname === DRIVER_ROUTES.HOME ||
        pathname.startsWith(DRIVER_ROUTES.SEARCH) ||
        pathname.startsWith('/driver/parking/')
      );
    }
    if (path === DRIVER_ROUTES.PROFILE) {
      return (
        pathname === DRIVER_ROUTES.PROFILE ||
        pathname === DRIVER_ROUTES.VEHICLES
      );
    }
    return pathname === path;
  };

  const handleSwitchToHost = () => {
    setIsRoleModalOpen(false);
    switchRole('host');
    notify(
      'info',
      'Switched to Owner / Partner Mode',
      'Your driver vehicles, saved spaces, and bookings remain preserved.'
    );
    navigate(ROUTE_NAMESPACES.INDIVIDUAL_OWNER);
  };

  const handleStayDriver = () => {
    switchRole('driver');
    setIsRoleModalOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]/95 backdrop-blur-md">
        <Container
          maxWidth="xl"
          className="flex h-14 items-center justify-between gap-3 md:h-16 md:gap-8"
        >
          <div className="flex min-w-0 items-center gap-2">
            {isSubPage && (
              <IconButton
                ariaLabel="Go back"
                variant="ghost"
                size="sm"
                className="md:hidden -ml-2"
                icon={<ArrowLeft className="h-5 w-5" />}
                onClick={() => navigate(-1)}
              />
            )}
            <button
              type="button"
              onClick={() => navigate(DRIVER_ROUTES.HOME)}
              className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)] focus-visible:ring-offset-2"
              aria-label="SPOTZA Driver Home"
            >
              <Logo size="sm" />
            </button>
            <Badge variant="info" showIcon={false} className="hidden lg:inline-flex">
              Demo Preview
            </Badge>
          </div>

          <nav
            aria-label="Driver desktop navigation"
            className="hidden md:flex items-center gap-6"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const active = isNavActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative whitespace-nowrap py-2 text-sm font-semibold transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)] rounded-md px-1',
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

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={
                <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
              }
              onClick={() => setIsRoleModalOpen(true)}
            >
              Switch Role
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={
                <CarFront className="h-4 w-4 text-[var(--spotza-emerald)]" />
              }
              onClick={() => navigate(DRIVER_ROUTES.VEHICLES)}
              className="hidden lg:inline-flex"
            >
              {defaultVehicle ? defaultVehicle.label : 'Vehicles'}
            </Button>
            <button
              type="button"
              onClick={() => navigate(DRIVER_ROUTES.PROFILE)}
              aria-label="Open driver profile"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)] focus-visible:ring-offset-2"
            >
              <Avatar name="Demo Driver" size="sm" />
            </button>
          </div>
        </Container>
      </header>

      <Modal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        title="Switch SPOTZA Role"
        description="Use both roles with the same session without logging out."
        footer={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsRoleModalOpen(false)}
          >
            Cancel
          </Button>
        }
      >
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleStayDriver}
            className={cn(
              'flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
              activeRole === 'driver'
                ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)]/55'
                : 'border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] hover:border-[var(--spotza-emerald)]/50'
            )}
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--spotza-emerald)] text-[var(--spotza-deep-forest)]"
              >
                <CarFront className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                  Find Parking (Driver)
                </p>
                <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
                  Search parking, manage vehicles, and preview bookings.
                </p>
              </div>
            </div>
            {activeRole === 'driver' && (
              <Badge variant="success" showIcon={false}>
                Active
              </Badge>
            )}
          </button>

          <button
            type="button"
            onClick={handleSwitchToHost}
            className={cn(
              'flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
              activeRole === 'host'
                ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)]/55'
                : 'border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] hover:border-[var(--spotza-emerald)]/50'
            )}
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--spotza-deep-forest)]/10 text-[var(--spotza-deep-forest)]"
              >
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                  List &amp; Manage Parking (Owner / Business Partner)
                </p>
                <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
                  Switch to the host workspace placeholder while keeping your
                  driver state intact.
                </p>
              </div>
            </div>
            <Badge variant="info" showIcon={false}>
              Structure 04
            </Badge>
          </button>
        </div>
      </Modal>
    </>
  );
}
