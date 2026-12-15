import { Bookmark, CalendarCheck2, Compass, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DRIVER_ROUTES } from '@/src/constants/routes';
import { cn } from '@/src/utils/cn';

const MOBILE_NAV_TABS = [
  {
    label: 'Explore',
    path: DRIVER_ROUTES.HOME,
    icon: Compass,
  },
  {
    label: 'Bookings',
    path: DRIVER_ROUTES.BOOKINGS,
    icon: CalendarCheck2,
  },
  {
    label: 'Saved',
    path: DRIVER_ROUTES.SAVED,
    icon: Bookmark,
  },
  {
    label: 'Profile',
    path: DRIVER_ROUTES.PROFILE,
    icon: User,
  },
] as const;

export function DriverBottomNavigation() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isTabActive = (path: string) => {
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

  return (
    <nav
      aria-label="Driver mobile navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4 items-center px-2">
        {MOBILE_NAV_TABS.map((tab) => {
          const active = isTabActive(tab.path);
          const Icon = tab.icon;

          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
                active
                  ? 'text-[var(--spotza-deep-forest)]'
                  : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 h-1 w-6 rounded-full bg-[var(--spotza-emerald)]"
                />
              )}
              <Icon
                aria-hidden="true"
                className={cn(
                  'h-5 w-5',
                  active
                    ? 'text-[var(--spotza-emerald)] stroke-[2.4]'
                    : 'stroke-[1.9]'
                )}
              />
              <span className="text-[11px] font-semibold tracking-tight leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
