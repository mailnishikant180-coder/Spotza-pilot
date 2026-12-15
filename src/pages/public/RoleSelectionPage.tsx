import {
  ArrowRight,
  Building2,
  CarFront,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { useRole, type SpotzaUserRole } from '@/src/app/RoleContext';
import { Badge, Button, Card, Container, Logo } from '@/src/components';
import { BRAND } from '@/src/constants/brand';
import {
  AUTH_ROUTES,
  DEV_ROUTES,
  DRIVER_ROUTES,
  ROUTE_NAMESPACES,
} from '@/src/constants/routes';

export function RoleSelectionPage() {
  const navigate = useNavigate();
  const { session, signOutPreview } = useAuth();
  const { selectInitialRole, resetRoleSessionForFreshLaunch } = useRole();

  const handleChooseRole = (role: SpotzaUserRole) => {
    selectInitialRole(role);
    navigate(
      role === 'driver'
        ? DRIVER_ROUTES.HOME
        : ROUTE_NAMESPACES.INDIVIDUAL_OWNER
    );
  };

  const handlePreviewUnauthenticated = () => {
    resetRoleSessionForFreshLaunch();
    signOutPreview();
    navigate(AUTH_ROUTES.SIGN_IN);
  };

  return (
    <main className="flex min-h-screen w-full items-center bg-[var(--spotza-warm-white)] py-10 text-[var(--spotza-text-primary)]">
      <Container maxWidth="md" className="space-y-8">
        <header className="space-y-3 text-center">
          <div className="flex justify-center">
            <Logo size="lg" variant="full" />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge variant="success">
              {session ? `${session.displayName} · Session Active` : 'Demo Session'}
            </Badge>
            <Badge variant="info" showIcon={false}>
              One Account · Multi-Role Access
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            How would you like to use {BRAND.name} today?
          </h1>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-[var(--spotza-text-secondary)] sm:text-base">
            Returning sessions skip login and open directly here. Choose your
            mode below — switching roles later keeps your session active without
            signing out.
          </p>
        </header>

        <section
          aria-label="Choose SPOTZA role"
          className="grid gap-5 sm:grid-cols-2"
        >
          <Card
            padding="lg"
            className="flex flex-col justify-between border-[var(--spotza-emerald)]/35 shadow-[0_10px_28px_rgba(16,45,37,0.06)]"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]"
                >
                  <CarFront className="h-6 w-6 text-[var(--spotza-emerald)]" />
                </span>
                <Badge variant="success">Available Now</Badge>
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[var(--spotza-deep-forest)]">
                  Find Parking (Driver)
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
                  Search nearby demo parking spots, select your saved vehicle,
                  compare hourly or monthly rates, and preview instant booking.
                </p>
              </div>
            </div>

            <div className="mt-6">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => handleChooseRole('driver')}
              >
                Continue as Driver
              </Button>
            </div>
          </Card>

          <Card
            padding="lg"
            className="flex flex-col justify-between border-[var(--spotza-border-subtle)]"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  aria-hidden="true"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--spotza-deep-forest)]/8 text-[var(--spotza-deep-forest)]"
                >
                  <Building2 className="h-6 w-6 text-[var(--spotza-secondary-green)]" />
                </span>
                <Badge variant="info" showIcon={false}>
                  Structure 04 Next
                </Badge>
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[var(--spotza-deep-forest)]">
                  List &amp; Manage Parking
                </h2>
                <p className="mt-1 text-xs font-semibold text-[var(--spotza-secondary-green)]">
                  Owner / Business Partner
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
                  Enter the host workspace placeholder. Full owner and commercial
                  partner dashboards are scheduled for Structure 04.
                </p>
              </div>
            </div>

            <div className="mt-6">
              <Button
                variant="outline"
                size="lg"
                fullWidth
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => handleChooseRole('host')}
              >
                Open Host Mode
              </Button>
            </div>
          </Card>
        </section>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-[var(--spotza-border-subtle)] pt-5 text-xs text-[var(--spotza-text-secondary)] sm:flex-row">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck
              className="h-4 w-4 text-[var(--spotza-emerald)]"
              aria-hidden="true"
            />
            Placeholder session only · Real authentication connects in Structure 07
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handlePreviewUnauthenticated}
              className="inline-flex items-center gap-1 font-semibold text-[var(--spotza-deep-forest)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)] rounded px-1"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Test Sign-In Entry (/auth)
            </button>
            <button
              type="button"
              onClick={() => navigate(DEV_ROUTES.COMPONENT_SHOWCASE)}
              className="font-semibold text-[var(--spotza-secondary-green)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)] rounded px-1"
            >
              UI Component Showcase
            </button>
          </div>
        </footer>
      </Container>
    </main>
  );
}
