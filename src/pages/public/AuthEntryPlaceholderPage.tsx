import { ArrowRight, KeyRound, ShieldAlert, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { useRole } from '@/src/app/RoleContext';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Divider,
  Logo,
} from '@/src/components';
import { BRAND } from '@/src/constants/brand';
import { AUTH_ROUTES, DRIVER_ROUTES } from '@/src/constants/routes';

export function AuthEntryPlaceholderPage() {
  const navigate = useNavigate();
  const { authStatus, beginSignInPreview } = useAuth();
  const { resetRoleSessionForFreshLaunch } = useRole();

  const handleEnterAuthenticatedPreview = () => {
    resetRoleSessionForFreshLaunch();
    beginSignInPreview();
    navigate(AUTH_ROUTES.ROLE_SELECTION);
  };

  return (
    <main className="flex min-h-screen w-full items-center bg-[var(--spotza-warm-white)] py-10 text-[var(--spotza-text-primary)]">
      <Container maxWidth="sm" className="space-y-6">
        <header className="space-y-3 text-center">
          <div className="flex justify-center">
            <Logo size="lg" variant="full" />
          </div>
          <div className="flex justify-center">
            <Badge variant="warning" showIcon={false}>
              Structure 07 Auth Entry Placeholder
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            Sign In or Create Account
          </h1>
          <p className="text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
            Unauthenticated customers are routed here on app launch. Returning
            customers with a verified session skip this screen and proceed
            directly to SPOTZA role selection.
          </p>
        </header>

        <Alert variant="info" title="Authentication Deferred to Structure 07">
          Real sign-in, OTP verification, token handling, and persistent session
          validation will be implemented in Structure 07. No fake login forms,
          passwords, or permanent browser credentials are stored here.
        </Alert>

        <Card
          padding="lg"
          header={
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]"
                >
                  <KeyRound className="h-5 w-5 text-[var(--spotza-emerald)]" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    {BRAND.name} Account Entry
                  </h2>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    Current state:{' '}
                    {authStatus === 'authenticated'
                      ? 'Demo Preview Session Active'
                      : 'Unauthenticated Preview'}
                  </p>
                </div>
              </div>
              <Badge
                variant={authStatus === 'authenticated' ? 'success' : 'default'}
                showIcon={false}
              >
                {authStatus === 'authenticated' ? 'Session Ready' : 'Signed Out'}
              </Badge>
            </div>
          }
        >
          <div className="space-y-5">
            <div className="rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-4 text-xs leading-relaxed text-[var(--spotza-text-secondary)]">
              <p className="font-bold text-[var(--spotza-deep-forest)]">
                Future Structure 07 Capabilities Reserved Here:
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>Verified Sign In &amp; Create Account flow</li>
                <li>Persistent returning-customer session restoration</li>
                <li>
                  Single-account access to both Driver and Owner/Business Partner
                  roles
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                leftIcon={<UserCheck className="h-4 w-4" />}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={handleEnterAuthenticatedPreview}
              >
                Preview Authenticated Session → Role Selection
              </Button>

              <Divider spacing="none" />

              <Button
                variant="outline"
                size="md"
                fullWidth
                onClick={() => navigate(DRIVER_ROUTES.HOME)}
              >
                Browse Driver Interface Demo Directly
              </Button>
            </div>
          </div>
        </Card>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--spotza-text-secondary)]">
          <ShieldAlert
            className="h-3.5 w-3.5 shrink-0 text-[var(--spotza-emerald)]"
            aria-hidden="true"
          />
          Preview control only — does not store passwords or permanent auth
          tokens.
        </p>
      </Container>
    </main>
  );
}
