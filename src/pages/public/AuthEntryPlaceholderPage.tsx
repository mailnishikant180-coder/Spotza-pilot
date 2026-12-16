import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MessageSquare,
  Phone,
  ShieldAlert,
  Sparkles,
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
  OtpVerificationCard,
} from '@/src/components';
import { BRAND } from '@/src/constants/brand';
import {
  AUTH_ROUTES,
  DRIVER_ROUTES,
  PUBLIC_ROUTES,
} from '@/src/constants/routes';
import {
  SUPPORTED_DIAL_CODES,
  requestLoginOtp,
  requestPasswordRecoveryEmail,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  updateAuthenticatedPassword,
  verifyLoginOtp,
  type AuthDeliveryChannel,
} from '@/src/services';
import type { AuthEntryStatus } from '@/src/types/account';
import { cn } from '@/src/utils/cn';
import { sanitizeInternalRedirectPath } from '@/src/utils/navigation';

type AuthScreenTab = 'sign-in' | 'sign-up' | 'recovery';
type LoginMethod = 'email-otp' | 'phone-otp' | 'email-password';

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

  // Default to passwordless Email OTP as recommended for pilot cost control
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('email-otp');

  // Input states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [sendViaWhatsApp, setSendViaWhatsApp] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // OTP Verification state
  const [otpSentTarget, setOtpSentTarget] = useState<string | null>(null);
  const [otpChannel, setOtpChannel] = useState<AuthDeliveryChannel>('email');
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
    setActiveTab(tab);
    if (!isLiveBackend) {
      if (tab === 'sign-up') {
        setAuthEntryPreviewStatus('new-customer');
      } else if (authStatus === 'new-customer') {
        setAuthEntryPreviewStatus('logged-out');
      }
    }
  };

  // Passwordless Email OTP Request
  const handleRequestEmailOtp = async (e?: FormEvent) => {
    e?.preventDefault();
    clearFeedback();
    setIsSubmitting(true);

    const res = await requestLoginOtp({
      channel: 'email',
      email,
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.error.message);
      return;
    }

    setOtpSentTarget(res.data.destination);
    setOtpChannel('email');
    setCooldownSeconds(res.data.cooldownSeconds || OTP_COOLDOWN_SECONDS);
    setInfoMessage(res.data.message);
  };

  // Phone OTP Request (SMS / WhatsApp) — Prepared for Post-Revenue Activation
  const handleRequestPhoneOtp = async (e?: FormEvent) => {
    e?.preventDefault();
    clearFeedback();
    setIsSubmitting(true);

    const res = await requestLoginOtp({
      channel: 'sms',
      countryCode,
      phone,
      sendViaWhatsApp,
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.error.message);
      return;
    }

    setOtpSentTarget(res.data.destination);
    setOtpChannel(sendViaWhatsApp ? 'whatsapp' : 'sms');
    setCooldownSeconds(res.data.cooldownSeconds || OTP_COOLDOWN_SECONDS);
    setInfoMessage(res.data.message);
  };

  // OTP Verification Submission
  const handleVerifyOtp = async (token: string) => {
    if (!otpSentTarget) return;
    clearFeedback();
    setIsSubmitting(true);

    const res = await verifyLoginOtp({
      channel: otpChannel,
      identifier: otpSentTarget,
      token,
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.error.message);
      return;
    }

    resetRoleSessionForFreshLaunch();
    navigate(redirectTarget, { replace: true });
  };

  // Legacy Email & Password Sign In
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

  // Sign Up with Email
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
      phone: phone.trim() ? `${countryCode}${phone.trim()}` : undefined,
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

  // Password Recovery Request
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
      `Password recovery link sent to ${result.data.email} (if email delivery is configured in Supabase Auth).`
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
            {isLiveBackend ? 'Supabase Auth Staging' : 'Demo Mode (Auth Offline)'}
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
            Passwordless access across Driver, Parking Owner, and Operator accounts.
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

        {errorMessage && (
          <Alert variant="error" title="Authentication Notice">
            {errorMessage}
          </Alert>
        )}

        {infoMessage && (
          <Alert variant="success" title="Verification Sent">
            {infoMessage}
          </Alert>
        )}

        {/* REUSABLE OTP VERIFICATION SCREEN WHEN CODE HAS BEEN REQUESTED */}
        {otpSentTarget ? (
          <OtpVerificationCard
            destination={otpSentTarget}
            channel={otpChannel}
            cooldownSeconds={cooldownSeconds}
            isVerifying={isSubmitting}
            errorMessage={errorMessage}
            onVerify={handleVerifyOtp}
            onResend={() => {
              if (otpChannel === 'email') {
                return handleRequestEmailOtp();
              }
              return handleRequestPhoneOtp();
            }}
            onChangeDestination={() => {
              setOtpSentTarget(null);
              clearFeedback();
            }}
          />
        ) : (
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
                    Sign In (OTP)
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
                    Register
                  </button>
                </div>
              )}

              {/* SIGN IN: TWO DISTINCT AUTHENTICATION METHODS */}
              {activeTab === 'sign-in' && (
                <div className="space-y-4">
                  {/* Authentication Method Selector Tabs */}
                  <div className="grid grid-cols-2 gap-2 border-b border-[var(--spotza-border-subtle)] pb-3">
                    <button
                      type="button"
                      onClick={() => {
                        clearFeedback();
                        setLoginMethod('email-otp');
                      }}
                      className={cn(
                        'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border p-2.5 text-xs font-bold transition-all',
                        loginMethod === 'email-otp'
                          ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)] shadow-xs'
                          : 'border-[var(--spotza-border-subtle)] text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
                      )}
                    >
                      <Mail className="h-4 w-4 text-[var(--spotza-emerald)]" />
                      <span>Email OTP (Active)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        clearFeedback();
                        setLoginMethod('phone-otp');
                      }}
                      className={cn(
                        'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border p-2.5 text-xs font-bold transition-all',
                        loginMethod === 'phone-otp'
                          ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)] shadow-xs'
                          : 'border-[var(--spotza-border-subtle)] text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
                      )}
                    >
                      <Phone className="h-4 w-4 text-[var(--spotza-emerald)]" />
                      <span>Phone OTP (SMS / WA)</span>
                    </button>
                  </div>

                  {/* OPTION B: EMAIL OTP LOGIN */}
                  {loginMethod === 'email-otp' && (
                    <form onSubmit={handleRequestEmailOtp} className="space-y-4">
                      <div className="rounded-xl bg-[var(--spotza-mint)]/30 border border-[var(--spotza-emerald)]/30 p-3 text-xs text-[var(--spotza-deep-forest)]">
                        <p className="font-bold flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4 text-[var(--spotza-emerald)]" />
                          <span>Cost-Free Passwordless Pilot Login</span>
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[var(--spotza-text-secondary)]">
                          Enter your email address to receive an instant, secure 6-digit login code. No passwords required.
                        </p>
                      </div>

                      <Input
                        label="Email Address"
                        type="email"
                        autoComplete="email"
                        placeholder="driver@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />

                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        isLoading={isSubmitting}
                        loadingText="Sending OTP..."
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                      >
                        Send 6-Digit Email OTP
                      </Button>

                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setLoginMethod('email-password')}
                          className="text-xs text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)] underline"
                        >
                          Prefer password? Sign in with password instead
                        </button>
                      </div>
                    </form>
                  )}

                  {/* OPTION A: PHONE NUMBER (SMS / WHATSAPP) LOGIN */}
                  {loginMethod === 'phone-otp' && (
                    <form onSubmit={handleRequestPhoneOtp} className="space-y-4">
                      {/* Prepared State & Cost Control Notice */}
                      <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 text-xs text-amber-900">
                        <p className="font-bold flex items-center gap-1.5">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                          <span>Phone Gateway: Prepared (Deactivated for Pilot)</span>
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
                          To protect pilot development funds, commercial SMS and WhatsApp messaging providers will be activated after funding and revenue generation. Please use <strong>Email OTP</strong> to sign in.
                        </p>
                      </div>

                      {/* Country Code & Phone Number Input */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="phone-input"
                          className="block text-xs font-bold text-[var(--spotza-deep-forest)]"
                        >
                          Mobile Phone Number
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            aria-label="Select Country Dial Code"
                            className="w-36 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-2 py-2 text-xs font-semibold text-[var(--spotza-text-primary)] focus:border-[var(--spotza-emerald)] focus:outline-none"
                          >
                            {SUPPORTED_DIAL_CODES.map((item) => (
                              <option key={item.code} value={item.code}>
                                {item.flag} {item.code}
                              </option>
                            ))}
                          </select>
                          <input
                            id="phone-input"
                            type="tel"
                            inputMode="tel"
                            placeholder="9876543210"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="flex-1 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-semibold text-[var(--spotza-text-primary)] focus:border-[var(--spotza-emerald)] focus:outline-none"
                            required
                          />
                        </div>
                      </div>

                      {/* Optional WhatsApp Checkbox */}
                      <Checkbox
                        checked={sendViaWhatsApp}
                        onChange={(e) => setSendViaWhatsApp(e.target.checked)}
                        label={
                          <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--spotza-deep-forest)]">
                            <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Send OTP on WhatsApp</span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                              Optional
                            </span>
                          </span>
                        }
                      />

                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        isLoading={isSubmitting}
                        loadingText="Requesting OTP..."
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                      >
                        {sendViaWhatsApp ? 'Send OTP via WhatsApp' : 'Send OTP via SMS'}
                      </Button>

                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setLoginMethod('email-otp')}
                          className="text-xs text-[var(--spotza-emerald)] hover:underline font-semibold"
                        >
                          ← Switch to active Email OTP login
                        </button>
                      </div>
                    </form>
                  )}

                  {/* LEGACY PASSWORD SIGN IN OPTION */}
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
                        <div className="flex justify-between items-center text-xs">
                          <button
                            type="button"
                            onClick={() => setLoginMethod('email-otp')}
                            className="font-semibold text-[var(--spotza-emerald)] hover:underline"
                          >
                            ← Use Email OTP instead
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTabChange('recovery')}
                            className="text-[var(--spotza-secondary-green)] underline-offset-4 hover:underline"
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
                        Sign In with Password
                      </Button>
                    </form>
                  )}
                </div>
              )}

              {/* REGISTRATION FLOW */}
              {activeTab === 'sign-up' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[var(--spotza-mint)]/30 border border-[var(--spotza-emerald)]/30 p-3 text-xs text-[var(--spotza-deep-forest)]">
                    <p className="font-bold flex items-center gap-1.5">
                      <UserPlus className="h-4 w-4 text-[var(--spotza-emerald)]" />
                      <span>Passwordless Pilot Registration</span>
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--spotza-text-secondary)]">
                      New drivers and hosts can also register instantly via{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('sign-in');
                          setLoginMethod('email-otp');
                        }}
                        className="font-bold underline text-[var(--spotza-deep-forest)]"
                      >
                        Email OTP
                      </button>{' '}
                      without setting a password.
                    </p>
                  </div>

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
                    <div className="space-y-1.5">
                      <label
                        htmlFor="signup-phone"
                        className="block text-xs font-bold text-[var(--spotza-deep-forest)]"
                      >
                        Phone Number (Optional)
                      </label>
                      <div className="flex gap-2">
                        <select
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          aria-label="Country Dial Code"
                          className="w-28 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-2 py-2 text-xs font-semibold text-[var(--spotza-text-primary)]"
                        >
                          {SUPPORTED_DIAL_CODES.map((item) => (
                            <option key={item.code} value={item.code}>
                              {item.flag} {item.code}
                            </option>
                          ))}
                        </select>
                        <input
                          id="signup-phone"
                          type="tel"
                          placeholder="9876543210"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="flex-1 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-semibold text-[var(--spotza-text-primary)]"
                        />
                      </div>
                    </div>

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
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="p-1 text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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

              {/* DEMO MODE VERIFICATION PREVIEWS */}
              {!isLiveBackend && (
                <>
                  <Divider spacing="none" />
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
                      Demo Mode Workspace Controls (Auth Offline)
                    </p>
                    <Button
                      variant="secondary"
                      size="md"
                      fullWidth
                      leftIcon={<UserCheck className="h-4 w-4" />}
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                      onClick={handleRestoreDemoSession}
                    >
                      Preview Role Selection (Demo Session)
                    </Button>
                    <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
                      <Button
                        variant={authStatus === 'new-customer' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => handleSimulateDemoState('new-customer')}
                      >
                        New User
                      </Button>
                      <Button
                        variant={authStatus === 'logged-out' ? 'secondary' : 'ghost'}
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
        )}

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--spotza-text-secondary)]">
          <ShieldAlert
            className="h-3.5 w-3.5 shrink-0 text-[var(--spotza-emerald)]"
            aria-hidden="true"
          />
          {BRAND.name} authenticates solely through Supabase Auth (6-digit Login OTP) and enforces access via PostgreSQL RLS.
        </p>
      </Container>
    </main>
  );
}
