import {
  AlertCircle,
  ArrowRight,
  Building2,
  CarFront,
  Home,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { useRole, type SpotzaUserRole } from '@/src/app/RoleContext';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Container,
  Logo,
} from '@/src/components';
import { BRAND } from '@/src/constants/brand';
import {
  AUTH_ROUTES,
  BUSINESS_ROUTES,
  DEV_ROUTES,
  DRIVER_ROUTES,
  OWNER_ROUTES,
} from '@/src/constants/routes';

const ROLE_CARDS: ReadonlyArray<{
  role: SpotzaUserRole;
  title: string;
  subtitle: string;
  description: string;
  targetRoute: string;
  ctaLabel: string;
  icon: typeof CarFront;
}> = [
  {
    role: 'driver',
    title: 'Find Parking (Driver)',
    subtitle: 'Driver Interface',
    description:
      'Search nearby demo parking spots, select your saved vehicle, compare rates, and preview instant booking.',
    targetRoute: DRIVER_ROUTES.HOME,
    ctaLabel: 'Continue as Driver',
    icon: CarFront,
  },
  {
    role: 'individual-owner',
    title: 'Individual Owner',
    subtitle: 'OwnerDashboard',
    description:
      'List and manage personal or residential parking bays, view owner booking summaries, and inspect payout placeholders.',
    targetRoute: OWNER_ROUTES.DASHBOARD,
    ctaLabel: 'Open Owner Dashboard',
    icon: Home,
  },
  {
    role: 'business-partner',
    title: 'Business Partner',
    subtitle: 'BusinessDashboard',
    description:
      'Manage multi-bay commercial garages, property fleets, partner schedules, and business account details.',
    targetRoute: BUSINESS_ROUTES.DASHBOARD,
    ctaLabel: 'Open Business Dashboard',
    icon: Building2,
  },
];

export function RoleSelectionPage() {
  const navigate = useNavigate();
  const {
    account,
    customerProfile,
    enabledRoles,
    pendingRoleRequests,
    signOutPreview,
    requestRoleActivation,
    toggleRoleEnabledPreview,
  } = useAuth();
  const { selectInitialRole, resetRoleSessionForFreshLaunch } = useRole();

  const handleChooseRole = (role: SpotzaUserRole, targetRoute: string) => {
    if (role !== 'driver' && !enabledRoles.includes(role)) {
      requestRoleActivation(role);
      return;
    }
    selectInitialRole(role);
    navigate(targetRoute);
  };

  const handleSignOutPreview = () => {
    resetRoleSessionForFreshLaunch();
    signOutPreview();
    navigate(AUTH_ROUTES.SIGN_IN);
  };

  return (
    <main className="flex min-h-screen w-full items-center bg-[var(--spotza-warm-white)] py-10 text-[var(--spotza-text-primary)]">
      <Container maxWidth="xl" className="space-y-8">
        <header className="space-y-3 text-center">
          <div className="flex justify-center">
            <Logo size="lg" variant="full" />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge variant="success">
              {customerProfile?.fullName ?? 'Demo Account'} · Session Restored
            </Badge>
            <Badge variant="info" showIcon={false}>
              Account ID: {account?.accountId ?? 'Pending'}
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            Choose your {BRAND.name} role
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[var(--spotza-text-secondary)] sm:text-base">
            Returning sessions skip login and open directly here. Use Driver,
            Individual Owner, and Business Partner through one customer account
            — switching roles never logs you out.
          </p>
        </header>

        {pendingRoleRequests.length > 0 && (
          <Alert
            variant="info"
            title="Role Activation Interface Prepared (Structure 07)"
          >
            Activation request prepared for{' '}
            <strong>{pendingRoleRequests.join(', ')}</strong>. Role approval and
            identity verification will connect in Structure 07 (no fabricated
            approval is applied).
          </Alert>
        )}

        <section
          aria-label="Choose SPOTZA role"
          className="grid gap-5 md:grid-cols-3"
        >
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const isEnabled =
              card.role === 'driver' || enabledRoles.includes(card.role);
            const isPending = pendingRoleRequests.includes(card.role);

            return (
              <Card
                key={card.role}
                padding="lg"
                className="flex flex-col justify-between border-[var(--spotza-border-subtle)] shadow-[0_10px_28px_rgba(16,45,37,0.05)]"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]"
                    >
                      <Icon className="h-6 w-6 text-[var(--spotza-emerald)]" />
                    </span>
                    {isEnabled ? (
                      <Badge variant="success">Role Enabled</Badge>
                    ) : isPending ? (
                      <Badge variant="warning">Activation Requested</Badge>
                    ) : (
                      <Badge variant="default" showIcon={false}>
                        Not Enabled Yet
                      </Badge>
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-[var(--spotza-deep-forest)]">
                      {card.title}
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--spotza-secondary-green)]">
                      {card.subtitle}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
                      {card.description}
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-2.5">
                  <Button
                    variant={card.role === 'driver' ? 'primary' : 'secondary'}
                    size="lg"
                    fullWidth
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    onClick={() => handleChooseRole(card.role, card.targetRoute)}
                  >
                    {isEnabled
                      ? card.ctaLabel
                      : isPending
                        ? 'Activation Request Recorded'
                        : 'Request Role Activation'}
                  </Button>

                  {card.role !== 'driver' && (
                    <div className="pt-1">
                      <Checkbox
                        label="Demo: Role enabled on account"
                        checked={isEnabled}
                        onChange={(e) =>
                          toggleRoleEnabledPreview(card.role, e.target.checked)
                        }
                      />
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </section>

        <Alert variant="warning" title="Account Verification Deferred">
          Role eligibility checks and owner/business verification badges are
          placeholders until Structure 07 connects backend authorization.
        </Alert>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-[var(--spotza-border-subtle)] pt-5 text-xs text-[var(--spotza-text-secondary)] sm:flex-row">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck
              className="h-4 w-4 text-[var(--spotza-emerald)]"
              aria-hidden="true"
            />
            Single account session · Structure 07 authentication ready
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleSignOutPreview}
              className="inline-flex items-center gap-1 font-semibold text-[var(--spotza-deep-forest)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)] rounded px-1"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Test Sign Out / Expired States (/auth)
            </button>
            <button
              type="button"
              onClick={() => navigate(DEV_ROUTES.COMPONENT_SHOWCASE)}
              className="inline-flex items-center gap-1 font-semibold text-[var(--spotza-secondary-green)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)] rounded px-1"
            >
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              UI Component Showcase
            </button>
          </div>
        </footer>
      </Container>
    </main>
  );
}
