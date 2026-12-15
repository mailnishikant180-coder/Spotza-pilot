import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  KeyRound,
  Mail,
  Phone,
  ShieldAlert,
  UserCheck,
  UserPlus,
} from 'lucide-react';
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
  Input,
  Logo,
} from '@/src/components';
import { BRAND } from '@/src/constants/brand';
import { AUTH_ROUTES, DRIVER_ROUTES } from '@/src/constants/routes';
import type { AuthEntryStatus } from '@/src/types/account';
import { cn } from '@/src/utils/cn';

type AuthScreenTab = 'sign-in' | 'sign-up';
type ContactMethod = 'email' | 'mobile';

export function AuthEntryPlaceholderPage() {
  const navigate = useNavigate();
  const {
    authStatus,
    restoreSessionPreview,
    setAuthEntryPreviewStatus,
  } = useAuth();
  const { resetRoleSessionForFreshLaunch } = useRole();

  const [activeTab, setActiveTab] = useState<AuthScreenTab>(() =>
    authStatus === 'new-customer' ? 'sign-up' : 'sign-in'
  );
  const [contactMethod, setContactMethod] = useState<ContactMethod>('email');
  const [contactInput, setContactInput] = useState('');

  const handleTabSwitch = (tab: AuthScreenTab) => {
    setActiveTab(tab);
    if (tab === 'sign-up') {
      setAuthEntryPreviewStatus('new-customer');
    } else if (authStatus === 'new-customer') {
      setAuthEntryPreviewStatus('logged-out');
    }
  };

  const handleRestoreDemoSession = () => {
    resetRoleSessionForFreshLaunch();
    restoreSessionPreview();
    navigate(AUTH_ROUTES.ROLE_SELECTION);
  };

  const handleSimulateState = (status: AuthEntryStatus) => {
    setAuthEntryPreviewStatus(status);
    if (status === 'new-customer') {
      setActiveTab('sign-up');
    } else if (status === 'logged-out' || status === 'expired') {
      setActiveTab('sign-in');
    }
  };

  return (
    <main className="flex min-h-screen w-full items-center bg-[var(--spotza-warm-white)] py-10 text-[var(--spotza-text-primary)]">
      <Container maxWidth="sm" className="space-y-6">
        <header className="space-y-3 text-center">
          <div className="flex justify-center">
            <Logo size="lg" variant="full" />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge variant="warning" showIcon={false}>
              Structure 07 Auth Entry Placeholder
            </Badge>
            <Badge variant="info" showIcon={false}>
              State: {authStatus}
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            {activeTab === 'sign-up'
              ? 'Create SPOTZA Account'
              : 'Sign In to SPOTZA'}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
            {activeTab === 'sign-up'
              ? 'New customers register with email or mobile number (verification connects in Structure 07).'
              : 'Logged-out or expired sessions must re-authenticate here. A remembered email or phone number alone is never treated as proof of authentication.'}
          </p>
        </header>

        {authStatus === 'expired' && (
          <Alert variant="error" title="Session Expired — Re-Authentication Required">
            Your session is expired or invalid. Protected Individual Owner and
            Business Partner dashboards remain locked until a valid session is
            verified in Structure 07.
          </Alert>
        )}

        {authStatus === 'logged-out' && (
          <Alert variant="warning" title="Signed Out">
            You have signed out. Log in via Structure 07 authentication to
            access protected owner or business partner workspaces.
          </Alert>
        )}

        <Alert variant="info" title="Real Authentication Deferred to Structure 07">
          No fake login, OTP generation, password storage, or localStorage
          tokens are active here. Use the preview state switcher below to inspect
          authenticated role selection or unauthenticated entry handling.
        </Alert>

        <Card padding="lg">
          <div className="space-y-5">
            <div
              role="tablist"
              aria-label="Account entry mode"
              className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sign-in'}
                onClick={() => handleTabSwitch('sign-in')}
                className={cn(
                  'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold transition-colors sm:text-sm',
                  activeTab === 'sign-in'
                    ? 'bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]'
                    : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
                )}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Log In / Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sign-up'}
                onClick={() => handleTabSwitch('sign-up')}
                className={cn(
                  'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold transition-colors sm:text-sm',
                  activeTab === 'sign-up'
                    ? 'bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]'
                    : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
                )}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Create Account
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setContactMethod('email')}
                  className={cn(
                    'inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold',
                    contactMethod === 'email'
                      ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]'
                      : 'border-[var(--spotza-border-subtle)] text-[var(--spotza-text-secondary)]'
                  )}
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Email Address
                </button>
                <button
                  type="button"
                  onClick={() => setContactMethod('mobile')}
                  className={cn(
                    'inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold',
                    contactMethod === 'mobile'
                      ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]'
                      : 'border-[var(--spotza-border-subtle)] text-[var(--spotza-text-secondary)]'
                  )}
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  Mobile Number
                </button>
              </div>

              <Input
                label={
                  contactMethod === 'email'
                    ? 'Email Address (Structure 07 UI Placeholder)'
                    : 'Mobile Number (Structure 07 UI Placeholder)'
                }
                type={contactMethod === 'email' ? 'email' : 'tel'}
                placeholder={
                  contactMethod === 'email'
                    ? 'name@example.com'
                    : '+1 (555) 010-0000'
                }
                value={contactInput}
                onChange={(e) => setContactInput(e.target.value)}
                helperText="Input value is not verified or persisted as an auth token."
              />

              <Button
                variant="outline"
                size="md"
                fullWidth
                disabled
              >
                {activeTab === 'sign-up'
                  ? 'Continue Sign Up (Connects in Structure 07)'
                  : 'Continue Sign In (Connects in Structure 07)'}
              </Button>
            </div>

            <Divider spacing="none" />

            <div className="space-y-3">
              <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
                App-Entry State Preview Controls ({BRAND.name} Dev Verification)
              </p>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                leftIcon={<UserCheck className="h-4 w-4" />}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={handleRestoreDemoSession}
              >
                Simulate Returning Session → Role Selection
              </Button>

              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant={authStatus === 'new-customer' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => handleSimulateState('new-customer')}
                >
                  New User
                </Button>
                <Button
                  variant={authStatus === 'logged-out' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => handleSimulateState('logged-out')}
                >
                  Logged Out
                </Button>
                <Button
                  variant={authStatus === 'expired' ? 'secondary' : 'ghost'}
                  size="sm"
                  leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}
                  onClick={() => handleSimulateState('expired')}
                >
                  Expired
                </Button>
              </div>

              <Button
                variant="ghost"
                size="sm"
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
          {BRAND.name} never treats an unverified email/phone or selected role as
          authenticated identity.
        </p>
      </Container>
    </main>
  );
}
