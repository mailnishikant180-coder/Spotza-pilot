import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { useRole } from '@/src/app/RoleContext';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Container,
  Divider,
  Input,
  Logo,
} from '@/src/components';
import { BRAND } from '@/src/constants/brand';
import {
  AUTH_ROUTES,
  DRIVER_ROUTES,
  PUBLIC_ROUTES,
} from '@/src/constants/routes';
import {
  requestPasswordRecoveryEmail,
  sendEmailOtpOrMagicLink,
  sendPhoneOtpCode,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  updateAuthenticatedPassword,
  verifyEmailOtpCode,
  verifyPhoneOtpCode,
} from '@/src/services';
import type { AuthEntryStatus } from '@/src/types/account';
import { cn } from '@/src/utils/cn';
import { sanitizeInternalRedirectPath } from '@/src/utils/navigation';

type AuthScreenTab = 'sign-in' | 'sign-up' | 'recovery';
type LoginMethod = 'email-password' | 'email-otp' | 'phone-otp';
type SignUpMethod = 'email' | 'phone-otp';

const OTP_COOLDOWN_SECONDS = 60;

export function AuthEntryPlaceholderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    authStatus,
    isAuthenticated,
    isAuthLoading,
    isLiveBackend,
    isPasswordRecoveryMode,
    clearPasswordRecoveryMode,
    restoreSessionPreview,
    setAuthEntryPreviewStatus,
  } = useAuth();
  const { resetRoleSessionForFreshLaunch } = useRole();

  const initialMode = searchParams.get('mode');
  const initialTabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<AuthScreenTab>(() => {
    if (initialMode === 'recovery' || isPasswordRecoveryMode) return 'recovery';
    if (initialTabParam === 'sign-up' || authStatus === 'new-customer') {
      return 'sign-up';
    }
    return 'sign-in';
  });

  const [loginMethod, setLoginMethod] =
    useState<LoginMethod>('email-password');
  const [signUpMethod, setSignUpMethod] = useState<SignUpMethod>('email');

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Flow & feedback state
  const [otpSentTarget, setOtpSentTarget] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isPasswordRecoveryMode) {
      setActiveTab('recovery');
    }
  }, [isPasswordRecoveryMode]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const redirectTarget = sanitizeInternalRedirectPath(
    (location.state as { from?: string } | null)?.from,
    AUTH_ROUTES.ROLE_SELECTION
  );

  // Returning customers with a valid Supabase session skip login automatically
  // (unless actively completing a password recovery reset).
  if (
    isLiveBackend &&
    !isAuthLoading &&
    isAuthenticated &&
    !isPasswordRecoveryMode &&
    activeTab !== 'recovery'
  ) {
    return <Navigate to={redirectTarget} replace />;
  }

  const clearFeedback = () => {
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const handleTabChange = (tab: AuthScreenTab) => {
    clearFeedback();
    setOtpSentTarget(null);
    setOtpCode('');
    setActiveTab(tab);
    if (!isLiveBackend) {
      if (tab === 'sign-up') {
        setAuthEntryPreviewStatus('new-customer');
      } else if (authStatus === 'new-customer') {
        setAuthEntryPreviewStatus('logged-out');
      }
    }
  };

  const handleEmailPasswordLogin = async (event: FormEvent) => {
    event.preventDefault();
    clearFeedback();
    setIsSubmitting(true);
    const result = await signInWithEmailPassword({ email, password });
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    resetRoleSessionForFreshLaunch();
    navigate(redirectTarget, { replace: true });
  };

  const handleSendEmailOtp = async () => {
    clearFeedback();
    setIsSubmitting(true);
    const result = await sendEmailOtpOrMagicLink({ email });
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    setOtpSentTarget(result.data.email);
    setCooldownSeconds(OTP_COOLDOWN_SECONDS);
    setInfoMessage(
      `Verification email / magic link sent to ${result.data.email}. Enter the code below or open the link in your inbox.`
    );
  };

  const handleVerifyEmailOtp = async (event: FormEvent) => {
    event.preventDefault();
    clearFeedback();
    setIsSubmitting(true);
    const result = await verifyEmailOtpCode({ email, token: otpCode });
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    resetRoleSessionForFreshLaunch();
    navigate(redirectTarget, { replace: true });
  };

  const handleSendPhoneOtp = async (mode: 'sign-in' | 'sign-up') => {
    clearFeedback();
    setIsSubmitting(true);
    const result = await sendPhoneOtpCode({
      phone,
      fullName: mode === 'sign-up' ? fullName : undefined,
      mode,
      acceptedTerms: mode === 'sign-up' ? acceptedTerms : true,
    });
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    setOtpSentTarget(result.data.phone);
    setCooldownSeconds(OTP_COOLDOWN_SECONDS);
    setInfoMessage(
      `SMS verification code requested for ${result.data.phone}. Enter the OTP below to verify.`
    );
  };

  const handleVerifyPhoneOtp = async (event: FormEvent) => {
    event.preventDefault();
    clearFeedback();
    setIsSubmitting(true);
    const result = await verifyPhoneOtpCode({ phone, token: otpCode });
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    resetRoleSessionForFreshLaunch();
    navigate(redirectTarget, { replace: true });
  };

  const handleEmailSignUp = async (event: FormEvent) => {
    event.preventDefault();
    clearFeedback();
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    const result = await signUpWithEmailPassword({
      fullName,
      email,
      password,
      phone: phone.trim() || undefined,
      acceptedTerms,
    });
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    if (result.data.requiresVerification) {
      setInfoMessage(
        'Account created. Please check your email inbox to verify your email address before signing in.'
      );
      return;
    }

    resetRoleSessionForFreshLaunch();
    navigate(AUTH_ROUTES.ROLE_SELECTION, { replace: true });
  };

  const handleRecoveryRequest = async (event: FormEvent) => {
    event.preventDefault();
    clearFeedback();
    setIsSubmitting(true);
    const result = await requestPasswordRecoveryEmail(email);
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    setInfoMessage(
      `Password recovery link sent to ${result.data.email} (if email delivery is configured for this Supabase project).`
    );
  };

  const handleSetNewPassword = async (event: FormEvent) => {
    event.preventDefault();
    clearFeedback();
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    const result = await updateAuthenticatedPassword(password);
    setIsSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    clearPasswordRecoveryMode();
    setPassword('');
    setConfirmPassword('');
    setInfoMessage('Password updated successfully.');
    navigate(AUTH_ROUTES.ROLE_SELECTION, { replace: true });
  };

  const handleRestoreDemoSession = () => {
    resetRoleSessionForFreshLaunch();
    restoreSessionPreview();
    navigate(AUTH_ROUTES.ROLE_SELECTION);
  };

  const handleSimulateDemoState = (status: AuthEntryStatus) => {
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
        <div className="flex items-center justify-between">
          <Link
            to={PUBLIC_ROUTES.HOME}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--spotza-secondary-green)] hover:text-[var(--spotza-deep-forest)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to SPOTZA
          </Link>
          <Badge variant={isLiveBackend ? 'success' : 'warning'} showIcon={false}>
            {isLiveBackend ? 'Supabase Auth Active' : 'Demo Mode (Auth Offline)'}
          </Badge>
        </div>

        <header className="space-y-2 text-center">
          <div className="flex justify-center">
            <Logo size="lg" variant="full" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            {activeTab === 'sign-up'
              ? 'Create SPOTZA Account'
              : activeTab === 'recovery'
                ? 'Reset Your Password'
                : 'Sign In to SPOTZA'}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
            One account across Driver, Individual Owner, and Business Partner
            workspaces.
          </p>
        </header>

        {authStatus === 'expired' && (
          <Alert
            variant="error"
            title="Session Expired — Re-Authentication Required"
          >
            Your authentication session expired or was revoked. Please sign in
            again to access protected dashboards.
          </Alert>
        )}

        {authStatus === 'logged-out' && isLiveBackend && (
          <Alert variant="info" title="Signed Out">
            Sign in with your verified email or phone number to restore access to
            your SPOTZA account.
          </Alert>
        )}

        {!isLiveBackend && (
          <Alert
            variant="warning"
            title="Demo Mode — Supabase Auth Not Configured"
          >
            Configure <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to enable real registration,
            login, email verification, and SMS OTP. SPOTZA does not simulate
            OTP or fake authentication.
          </Alert>
        )}

        {errorMessage && (
          <Alert variant="error" title="Authentication Error">
            {errorMessage}
          </Alert>
        )}

        {infoMessage && (
          <Alert variant="success" title="Verification Notice">
            {infoMessage}
          </Alert>
        )}

        <Card padding="lg">
          <div className="space-y-5">
            {activeTab !== 'recovery' && (
              <div
                role="tablist"
                aria-label="Account entry mode"
                className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'sign-in'}
                  onClick={() => handleTabChange('sign-in')}
                  className={cn(
                    'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold transition-colors sm:text-sm',
                    activeTab === 'sign-in'
                      ? 'bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]'
                      : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
                  )}
                >
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  Log In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'sign-up'}
                  onClick={() => handleTabChange('sign-up')}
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
            )}

            {/* SIGN IN FLOW */}
            {activeTab === 'sign-in' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
                  {(
                    [
                      { id: 'email-password', label: 'Password', icon: Lock },
                      { id: 'email-otp', label: 'Email OTP', icon: Mail },
                      { id: 'phone-otp', label: 'Phone OTP', icon: Phone },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = loginMethod === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          clearFeedback();
                          setOtpSentTarget(null);
                          setOtpCode('');
                          setLoginMethod(item.id);
                        }}
                        className={cn(
                          'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors',
                          active
                            ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]'
                            : 'border-[var(--spotza-border-subtle)] text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {loginMethod === 'email-password' && (
                  <form onSubmit={handleEmailPasswordLogin} className="space-y-4">
                    <Input
                      label="Email Address"
                      type="email"
                      autoComplete="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <div className="space-y-1.5">
                      <Input
                        label="Password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        rightElement={
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={
                              showPassword ? 'Hide password' : 'Show password'
                            }
                            className="p-1 text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        }
                        required
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleTabChange('recovery')}
                          className="text-xs font-semibold text-[var(--spotza-secondary-green)] underline-offset-4 hover:underline"
                        >
                          Forgot password?
                        </button>
                      </div>
                    </div>
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={!isLiveBackend}
                      isLoading={isSubmitting}
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Sign In with Email
                    </Button>
                  </form>
                )}

                {loginMethod === 'email-otp' && (
                  <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
                    <Input
                      label="Registered Email Address"
                      type="email"
                      autoComplete="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      helperText="Requires email delivery configured in Supabase Auth."
                      required
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant={otpSentTarget ? 'outline' : 'primary'}
                        size="md"
                        fullWidth={!otpSentTarget}
                        disabled={!isLiveBackend || cooldownSeconds > 0}
                        isLoading={isSubmitting && !otpSentTarget}
                        leftIcon={<RefreshCw className="h-4 w-4" />}
                        onClick={() => void handleSendEmailOtp()}
                      >
                        {cooldownSeconds > 0
                          ? `Resend Code (${cooldownSeconds}s)`
                          : otpSentTarget
                            ? 'Resend Email OTP / Link'
                            : 'Send Email OTP / Magic Link'}
                      </Button>
                    </div>
                    {otpSentTarget && (
                      <>
                        <Input
                          label="Verification Code"
                          inputMode="numeric"
                          placeholder="Enter code from email"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          required
                        />
                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          fullWidth
                          disabled={!isLiveBackend}
                          isLoading={isSubmitting}
                        >
                          Verify Code &amp; Sign In
                        </Button>
                      </>
                    )}
                  </form>
                )}

                {loginMethod === 'phone-otp' && (
                  <form onSubmit={handleVerifyPhoneOtp} className="space-y-4">
                    <Input
                      label="Phone Number (E.164 format)"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+919876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      helperText="SMS OTP requires a configured SMS provider in Supabase Auth and may incur SMS charges."
                      required
                    />
                    <Button
                      type="button"
                      variant={otpSentTarget ? 'outline' : 'primary'}
                      size="md"
                      fullWidth
                      disabled={!isLiveBackend || cooldownSeconds > 0}
                      isLoading={isSubmitting && !otpSentTarget}
                      leftIcon={<RefreshCw className="h-4 w-4" />}
                      onClick={() => void handleSendPhoneOtp('sign-in')}
                    >
                      {cooldownSeconds > 0
                        ? `Resend SMS OTP (${cooldownSeconds}s)`
                        : otpSentTarget
                          ? 'Resend SMS OTP'
                          : 'Send SMS OTP'}
                    </Button>
                    {otpSentTarget && (
                      <>
                        <Input
                          label="SMS OTP Code"
                          inputMode="numeric"
                          placeholder="6-digit OTP"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          required
                        />
                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          fullWidth
                          disabled={!isLiveBackend}
                          isLoading={isSubmitting}
                        >
                          Verify OTP &amp; Sign In
                        </Button>
                      </>
                    )}
                  </form>
                )}
              </div>
            )}

            {/* SIGN UP FLOW */}
            {activeTab === 'sign-up' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearFeedback();
                      setOtpSentTarget(null);
                      setSignUpMethod('email');
                    }}
                    className={cn(
                      'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold',
                      signUpMethod === 'email'
                        ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]'
                        : 'border-[var(--spotza-border-subtle)] text-[var(--spotza-text-secondary)]'
                    )}
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Register with Email
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearFeedback();
                      setOtpSentTarget(null);
                      setSignUpMethod('phone-otp');
                    }}
                    className={cn(
                      'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold',
                      signUpMethod === 'phone-otp'
                        ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]'
                        : 'border-[var(--spotza-border-subtle)] text-[var(--spotza-text-secondary)]'
                    )}
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    Register with Phone OTP
                  </button>
                </div>

                {signUpMethod === 'email' ? (
                  <form onSubmit={handleEmailSignUp} className="space-y-4">
                    <Input
                      label="Full Name"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                    <Input
                      label="Email Address"
                      type="email"
                      autoComplete="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <Input
                      label="Phone Number (Optional, E.164)"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+919876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                    <Input
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      rightElement={
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? 'Hide password' : 'Show password'
                          }
                          className="p-1 text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      }
                      required
                    />
                    <Input
                      label="Confirm Password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />

                    <Checkbox
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      label={
                        <span>
                          I accept the SPOTZA{' '}
                          <Link
                            to={PUBLIC_ROUTES.TERMS}
                            className="font-bold text-[var(--spotza-secondary-green)] underline"
                          >
                            Terms of Service
                          </Link>{' '}
                          and{' '}
                          <Link
                            to={PUBLIC_ROUTES.PRIVACY}
                            className="font-bold text-[var(--spotza-secondary-green)] underline"
                          >
                            Privacy Policy
                          </Link>
                          .
                        </span>
                      }
                    />

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={!isLiveBackend}
                      isLoading={isSubmitting}
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Create Account
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyPhoneOtp} className="space-y-4">
                    <Input
                      label="Full Name"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                    <Input
                      label="Phone Number (E.164 format)"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+919876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      helperText="Requires configured SMS provider in Supabase Auth."
                      required
                    />
                    <Checkbox
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      label={
                        <span>
                          I accept the SPOTZA{' '}
                          <Link
                            to={PUBLIC_ROUTES.TERMS}
                            className="font-bold text-[var(--spotza-secondary-green)] underline"
                          >
                            Terms of Service
                          </Link>{' '}
                          and{' '}
                          <Link
                            to={PUBLIC_ROUTES.PRIVACY}
                            className="font-bold text-[var(--spotza-secondary-green)] underline"
                          >
                            Privacy Policy
                          </Link>
                          .
                        </span>
                      }
                    />
                    <Button
                      type="button"
                      variant={otpSentTarget ? 'outline' : 'primary'}
                      size="md"
                      fullWidth
                      disabled={!isLiveBackend || cooldownSeconds > 0}
                      isLoading={isSubmitting && !otpSentTarget}
                      onClick={() => void handleSendPhoneOtp('sign-up')}
                    >
                      {cooldownSeconds > 0
                        ? `Resend SMS OTP (${cooldownSeconds}s)`
                        : otpSentTarget
                          ? 'Resend Verification OTP'
                          : 'Send Verification OTP'}
                    </Button>
                    {otpSentTarget && (
                      <>
                        <Input
                          label="SMS OTP Code"
                          inputMode="numeric"
                          placeholder="6-digit OTP"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          required
                        />
                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          fullWidth
                          disabled={!isLiveBackend}
                          isLoading={isSubmitting}
                        >
                          Verify OTP &amp; Complete Registration
                        </Button>
                      </>
                    )}
                  </form>
                )}
              </div>
            )}

            {/* PASSWORD RECOVERY FLOW */}
            {activeTab === 'recovery' && (
              <div className="space-y-4">
                {isPasswordRecoveryMode ||
                (isAuthenticated && initialMode === 'recovery') ? (
                  <form onSubmit={handleSetNewPassword} className="space-y-4">
                    <Input
                      label="New Password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <Input
                      label="Confirm New Password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={!isLiveBackend}
                      isLoading={isSubmitting}
                    >
                      Update Password
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleRecoveryRequest} className="space-y-4">
                    <Input
                      label="Account Email Address"
                      type="email"
                      autoComplete="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      helperText="Sends a password reset email if email delivery is configured."
                      required
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={!isLiveBackend}
                      isLoading={isSubmitting}
                    >
                      Send Recovery Link
                    </Button>
                  </form>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  fullWidth
                  onClick={() => handleTabChange('sign-in')}
                >
                  Back to Sign In
                </Button>
              </div>
            )}

            {!isLiveBackend && (
              <>
                <Divider spacing="none" />
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
                    Demo Preview Controls (Not Real Authentication)
                  </p>
                  <Button
                    variant="secondary"
                    size="md"
                    fullWidth
                    leftIcon={<UserCheck className="h-4 w-4" />}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    onClick={handleRestoreDemoSession}
                  >
                    Preview Role Selection (Demo Mode)
                  </Button>
                  <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
                    <Button
                      variant={
                        authStatus === 'new-customer' ? 'secondary' : 'ghost'
                      }
                      size="sm"
                      onClick={() => handleSimulateDemoState('new-customer')}
                    >
                      New User
                    </Button>
                    <Button
                      variant={
                        authStatus === 'logged-out' ? 'secondary' : 'ghost'
                      }
                      size="sm"
                      onClick={() => handleSimulateDemoState('logged-out')}
                    >
                      Logged Out
                    </Button>
                    <Button
                      variant={authStatus === 'expired' ? 'secondary' : 'ghost'}
                      size="sm"
                      leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}
                      onClick={() => handleSimulateDemoState('expired')}
                    >
                      Expired
                    </Button>
                  </div>
                </div>
              </>
            )}

            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={() => navigate(DRIVER_ROUTES.HOME)}
            >
              Browse Public Driver Discovery
            </Button>
          </div>
        </Card>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--spotza-text-secondary)]">
          <ShieldAlert
            className="h-3.5 w-3.5 shrink-0 text-[var(--spotza-emerald)]"
            aria-hidden="true"
          />
          {BRAND.name} manages passwords and tokens solely through Supabase Auth
          SDK and enforces access via PostgreSQL RLS.
        </p>
      </Container>
    </main>
  );
}
