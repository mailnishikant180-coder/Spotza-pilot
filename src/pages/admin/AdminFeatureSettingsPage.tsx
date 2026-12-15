import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Lock,
  Plus,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Input,
  Logo,
} from '@/src/components';
import { AUTH_ROUTES } from '@/src/constants/routes';
import {
  setFeatureFlagEnabled,
  upsertFeatureFlag,
} from '@/src/services';

export function AdminFeatureSettingsPage() {
  const navigate = useNavigate();
  const {
    authUser,
    featureFlags,
    isLiveBackend,
    refreshAccountData,
  } = useAuth();

  const [featureKey, setFeatureKey] = useState('');
  const [featureName, setFeatureName] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleRegisterFeature = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    if (!isLiveBackend || !authUser) {
      setFeedback({
        variant: 'error',
        message:
          'Live Supabase connection and admin role authorization are required to register feature flags.',
      });
      return;
    }

    setIsSaving(true);
    const res = await upsertFeatureFlag({
      feature_key: featureKey,
      feature_name: featureName,
      description,
      is_enabled: false, // Always disabled initially per policy
      updated_by: authUser.id,
    });
    setIsSaving(false);

    if (!res.ok) {
      setFeedback({ variant: 'error', message: res.error.message });
      return;
    }

    setFeatureKey('');
    setFeatureName('');
    setDescription('');
    setFeedback({
      variant: 'success',
      message: `Feature "${res.data.feature_key}" registered in disabled (Coming Soon) state.`,
    });
    await refreshAccountData();
  };

  const handleToggle = async (key: string, nextEnabled: boolean) => {
    setFeedback(null);
    if (!isLiveBackend || !authUser) return;

    setTogglingKey(key);
    const res = await setFeatureFlagEnabled(key, nextEnabled, authUser.id);
    setTogglingKey(null);

    if (!res.ok) {
      setFeedback({ variant: 'error', message: res.error.message });
      return;
    }

    setFeedback({
      variant: 'success',
      message: `Feature "${key}" is now ${nextEnabled ? 'enabled' : 'disabled (Coming Soon)'}.`,
    });
    await refreshAccountData();
  };

  return (
    <div className="min-h-screen bg-[var(--spotza-warm-white)] py-8 text-[var(--spotza-text-primary)]">
      <Container maxWidth="lg" className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--spotza-border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <Logo size="sm" />
            <Badge variant="success">Authorized Admin</Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(AUTH_ROUTES.ROLE_SELECTION)}
          >
            Back to Role Selection
          </Button>
        </header>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)]">
            Admin Feature Availability Controls
          </h1>
          <p className="text-sm text-[var(--spotza-text-secondary)]">
            Controlled feature gating for future paid or infrastructure-backed
            capabilities. Disabled features stay locked on the backend and never
            trigger paid API or SMS charges.
          </p>
        </div>

        <Alert variant="info" title="Database-Enforced Authorization">
          Mutations to <code>feature_flags</code> require PostgreSQL{' '}
          <code>public.is_admin()</code> RLS verification. New features default
          to disabled (<code>is_enabled = false</code>) and no subscription or
          billing features are active.
        </Alert>

        {feedback && (
          <Alert
            variant={feedback.variant}
            title={feedback.variant === 'success' ? 'Updated' : 'Action Blocked'}
          >
            {feedback.message}
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Card
              padding="lg"
              header={
                <span className="inline-flex items-center gap-2 text-base font-bold text-[var(--spotza-deep-forest)]">
                  <Plus className="h-4 w-4 text-[var(--spotza-emerald)]" />
                  Register Feature Identifier
                </span>
              }
            >
              <form onSubmit={handleRegisterFeature} className="space-y-4">
                <Input
                  label="Unique Feature Key"
                  placeholder="e.g. feature_identifier"
                  value={featureKey}
                  onChange={(e) => setFeatureKey(e.target.value)}
                  helperText="Lowercase letters, numbers, and underscores (3–64 chars)."
                  required
                />
                <Input
                  label="Feature Display Name"
                  placeholder="Descriptive feature title"
                  value={featureName}
                  onChange={(e) => setFeatureName(e.target.value)}
                  required
                />
                <Input
                  label="Operational Scope Note"
                  placeholder="Brief description of gated capability"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  fullWidth
                  isLoading={isSaving}
                  disabled={!isLiveBackend}
                >
                  Register as Disabled (Coming Soon)
                </Button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <Card
              padding="lg"
              header={
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-base font-bold text-[var(--spotza-deep-forest)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--spotza-emerald)]" />
                    Registered Features ({featureFlags.length})
                  </span>
                </div>
              }
            >
              {featureFlags.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <Lock className="h-8 w-8 text-[var(--spotza-text-secondary)]" />
                  <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                    No future paid features registered yet
                  </p>
                  <p className="max-w-sm text-xs text-[var(--spotza-text-secondary)]">
                    SPOTZA does not activate or pre-seed paid features by
                    default. Register an identifier when ready for controlled
                    activation.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {featureFlags.map((flag) => (
                    <div
                      key={flag.feature_key}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                            {flag.feature_name}
                          </p>
                          <Badge
                            variant={flag.is_enabled ? 'success' : 'default'}
                            showIcon={false}
                          >
                            {flag.is_enabled ? 'Enabled' : 'Coming Soon'}
                          </Badge>
                        </div>
                        <p className="text-xs font-mono text-[var(--spotza-secondary-green)]">
                          {flag.feature_key}
                        </p>
                        {flag.description && (
                          <p className="text-xs text-[var(--spotza-text-secondary)]">
                            {flag.description}
                          </p>
                        )}
                      </div>

                      <Button
                        type="button"
                        variant={flag.is_enabled ? 'outline' : 'primary'}
                        size="sm"
                        isLoading={togglingKey === flag.feature_key}
                        leftIcon={
                          flag.is_enabled ? (
                            <ToggleRight className="h-4 w-4 text-[var(--spotza-emerald)]" />
                          ) : (
                            <ToggleLeft className="h-4 w-4" />
                          )
                        }
                        onClick={() =>
                          void handleToggle(flag.feature_key, !flag.is_enabled)
                        }
                      >
                        {flag.is_enabled ? 'Disable' : 'Enable'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </Container>
    </div>
  );
}
