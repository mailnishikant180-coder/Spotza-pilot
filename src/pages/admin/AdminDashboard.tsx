import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  MessageSquare,
  Percent,
  RefreshCcw,
  Settings,
  Shield,
  Users,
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
} from '@/src/components';
import { ADMIN_ROUTES, AUTH_ROUTES } from '@/src/constants/routes';
import { cn } from '@/src/utils/cn';
import { formatCurrency } from '@/src/pages/driver/utils/parkingFilters';

type AdminModuleId =
  | 'overview'
  | 'users'
  | 'owners'
  | 'listings'
  | 'bookings'
  | 'commission'
  | 'disputes'
  | 'analytics'
  | 'settings';

const ADMIN_MODULE_TABS: ReadonlyArray<{ id: AdminModuleId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users & Drivers' },
  { id: 'owners', label: 'Owners & Partners' },
  { id: 'listings', label: 'Listing Review Queue' },
  { id: 'bookings', label: 'Bookings & Ledger' },
  { id: 'commission', label: 'Provisional Commission' },
  { id: 'disputes', label: 'Disputes & Support' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'settings', label: 'Platform Settings' },
];

const SAMPLE_USERS = [
  {
    id: 'USR-1042',
    name: 'Aarav Sharma',
    role: 'Driver',
    city: 'Nehru Place, Delhi',
    status: 'Verified',
  },
  {
    id: 'USR-1048',
    name: 'Priya Nair',
    role: 'Individual Owner',
    city: 'Greater Kailash, Delhi',
    status: 'Pending KYC',
  },
  {
    id: 'USR-1054',
    name: 'MetroGate Commercial Hub',
    role: 'Business Partner',
    city: 'Connaught Place, Delhi',
    status: 'Verified',
  },
] as const;

const SAMPLE_LISTING_QUEUE = [
  {
    id: 'LST-301',
    title: 'Nehru Place Tower B Basement',
    operator: 'MetroGate Commercial Hub',
    bays: 42,
    rate: '₹80/hr',
    status: 'Pending Inspection',
  },
  {
    id: 'LST-302',
    title: 'Kalkaji Private Driveway Bay #2',
    operator: 'Rohan Malhotra',
    bays: 2,
    rate: '₹45/hr',
    status: 'Pending Photo Check',
  },
] as const;

const SAMPLE_TRANSACTIONS = [
  {
    ref: 'BK-2026-8941',
    listing: 'Nehru Place District Hub',
    gross: 354,
    commission: 28.32,
    status: 'Sample Confirmed',
  },
  {
    ref: 'BK-2026-8942',
    listing: 'Saket Select Annex Garage',
    gross: 590,
    commission: 47.2,
    status: 'Sample Pending Settlement',
  },
] as const;

export interface AdminDashboardProps {
  initialModule?: AdminModuleId;
}

export function AdminDashboard({
  initialModule = 'overview',
}: AdminDashboardProps = {}) {
  const navigate = useNavigate();
  const { authUser, isLiveBackend } = useAuth();
  const [activeModule, setActiveModule] =
    useState<AdminModuleId>(initialModule);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    setActiveModule(initialModule);
  }, [initialModule]);

  // Provisional Commission Configuration Preview (local UI state only)
  const [ownerCommissionPct, setOwnerCommissionPct] = useState('8');
  const [partnerCommissionPct, setPartnerCommissionPct] = useState('6.5');
  const [driverPlatformFeePct, setDriverPlatformFeePct] = useState('5');
  const [gstOnFeesPct, setGstOnFeesPct] = useState('18');
  const [commissionPreviewSaved, setCommissionPreviewSaved] = useState(false);
  const refreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, []);

  const handleRefreshMetrics = () => {
    setIsRefreshing(true);
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      setIsRefreshing(false);
      refreshTimerRef.current = null;
    }, 350);
  };

  const parsedOwnerRate = Math.max(0, Number(ownerCommissionPct) || 0);
  const parsedPartnerRate = Math.max(0, Number(partnerCommissionPct) || 0);
  const parsedDriverFee = Math.max(0, Number(driverPlatformFeePct) || 0);
  const parsedGstRate = Math.max(0, Number(gstOnFeesPct) || 0);

  const sampleBookingSubtotal = 1000;
  const sampleDriverFeeAmount = (sampleBookingSubtotal * parsedDriverFee) / 100;
  const sampleOwnerCommissionAmount = (sampleBookingSubtotal * parsedOwnerRate) / 100;
  const sampleGstAmount =
    ((sampleDriverFeeAmount + sampleOwnerCommissionAmount) * parsedGstRate) / 100;
  const sampleOwnerNetPayout =
    sampleBookingSubtotal - sampleOwnerCommissionAmount;

  return (
    <Container maxWidth="xl" className="space-y-8 py-8">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--spotza-border-subtle)] pb-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">SPOTZA Admin Control Centre</Badge>
            <Badge variant="warning" showIcon={false}>
              Sample Pilot Metrics (Placeholder)
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            Operations &amp; Administration Dashboard
          </h1>
          <p className="text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
            Active operator: {authUser?.email ?? 'admin@spotza.pilot'} · Session:{' '}
            {isLiveBackend ? 'Supabase Authenticated (RLS Enforced)' : 'Demo Admin Preview'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={
              <RefreshCcw
                className={isRefreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
              />
            }
            onClick={handleRefreshMetrics}
          >
            Refresh Preview
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Settings className="h-4 w-4" />}
            onClick={() => navigate(ADMIN_ROUTES.FEATURES)}
          >
            Feature &amp; Map Controls
          </Button>
        </div>
      </header>

      {/* Mandatory Placeholder Data Disclosure */}
      <Alert variant="warning" title="Sample Pilot Data Preview — Database Metrics Pending">
        Operational KPIs, user directories, approval queues, and financial figures
        on this screen are <strong>placeholder sample data</strong> for frontend
        UI verification. Live operational totals will appear once database schema
        migrations and admin aggregation RPCs are deployed.
      </Alert>

      {/* Expandable Admin Module Switcher */}
      <nav
        aria-label="Admin management modules"
        className="flex flex-wrap gap-2 rounded-2xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-2"
      >
        {ADMIN_MODULE_TABS.map((tab) => {
          const active = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveModule(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-xl px-3 py-2 text-xs font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
                active
                  ? 'bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]'
                  : 'text-[var(--spotza-text-secondary)] hover:bg-[var(--spotza-warm-white)] hover:text-[var(--spotza-deep-forest)]'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Key Sample Metrics Grid */}
      <section
        aria-label="Sample platform metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Card padding="md" className="border-[var(--spotza-emerald)]/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
                Sample Registered Users
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
                1,428
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">
                Placeholder: 1,210 drivers · 185 owners · 33 partners
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--spotza-mint)]">
              <Users className="h-5 w-5 text-[var(--spotza-emerald)]" />
            </div>
          </div>
        </Card>

        <Card padding="md" className="border-[var(--spotza-emerald)]/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
                Sample Properties &amp; Listings
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
                218 / 340
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">
                Placeholder: 312 active · 28 pending review
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--spotza-mint)]">
              <Building2 className="h-5 w-5 text-[var(--spotza-emerald)]" />
            </div>
          </div>
        </Card>

        <Card padding="md" className="border-[var(--spotza-emerald)]/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
                Sample Bookings &amp; Volume
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
                4,890
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">
                Placeholder: {formatCurrency(2480000, 'INR')} GMV · Provisional rate{' '}
                {parsedOwnerRate}%
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--spotza-mint)]">
              <CalendarCheck className="h-5 w-5 text-[var(--spotza-emerald)]" />
            </div>
          </div>
        </Card>

        <Card padding="md" className="border-[var(--spotza-emerald)]/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
                Sample Platform Fee Revenue
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
                {formatCurrency(198400, 'INR')}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">
                Placeholder estimate · Provisional GST {parsedGstRate}%
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--spotza-mint)]">
              <DollarSign className="h-5 w-5 text-[var(--spotza-emerald)]" />
            </div>
          </div>
        </Card>
      </section>

      {/* Active Module Detail View */}
      {activeModule === 'commission' && (
        <Card
          padding="lg"
          header={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Percent className="h-5 w-5 text-[var(--spotza-emerald)]" />
                <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Provisional Commission &amp; Fee Configuration
                </h2>
              </div>
              <Badge variant="warning" showIcon={false}>
                Provisional — Configurable Preview
              </Badge>
            </div>
          }
        >
          <div className="space-y-6">
            <Alert variant="info" title="Provisional Rates Notice">
              Commission and fee percentages below are{' '}
              <strong>provisional and configurable</strong> for financial model
              preview only. They are not hardcoded platform policy and will be
              persisted to PostgreSQL once billing tables are migrated.
            </Alert>

            {commissionPreviewSaved && (
              <Alert variant="success" title="Provisional Preview Applied">
                Sample calculation updated using {parsedOwnerRate}% owner
                commission, {parsedPartnerRate}% partner commission, and{' '}
                {parsedDriverFee}% driver platform fee (local session preview).
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Individual Owner Commission (%)"
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={ownerCommissionPct}
                onChange={(e) => {
                  setCommissionPreviewSaved(false);
                  setOwnerCommissionPct(e.target.value);
                }}
                helperText="Provisional peer-to-peer rate"
              />
              <Input
                label="Business Partner Commission (%)"
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={partnerCommissionPct}
                onChange={(e) => {
                  setCommissionPreviewSaved(false);
                  setPartnerCommissionPct(e.target.value);
                }}
                helperText="Provisional commercial fleet rate"
              />
              <Input
                label="Driver Service Fee (%)"
                type="number"
                step="0.5"
                min="0"
                max="20"
                value={driverPlatformFeePct}
                onChange={(e) => {
                  setCommissionPreviewSaved(false);
                  setDriverPlatformFeePct(e.target.value);
                }}
                helperText="Provisional checkout fee"
              />
              <Input
                label="Tax / GST on Platform Fees (%)"
                type="number"
                step="1"
                min="0"
                max="30"
                value={gstOnFeesPct}
                onChange={(e) => {
                  setCommissionPreviewSaved(false);
                  setGstOnFeesPct(e.target.value);
                }}
                helperText="Provisional tax estimate"
              />
            </div>

            <div className="rounded-2xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--spotza-secondary-green)]">
                Sample Settlement Simulation ({formatCurrency(sampleBookingSubtotal, 'INR')}{' '}
                Booking)
              </p>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    Driver Service Fee ({parsedDriverFee}%)
                  </p>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">
                    {formatCurrency(sampleDriverFeeAmount, 'INR')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    Owner Commission ({parsedOwnerRate}%)
                  </p>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">
                    {formatCurrency(sampleOwnerCommissionAmount, 'INR')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    Estimated Tax on Fees ({parsedGstRate}%)
                  </p>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">
                    {formatCurrency(sampleGstAmount, 'INR')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    Sample Net Owner Payout
                  </p>
                  <p className="font-extrabold text-[var(--spotza-emerald)]">
                    {formatCurrency(sampleOwnerNetPayout, 'INR')}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setCommissionPreviewSaved(true)}
              >
                Save Provisional Preview (Local)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setOwnerCommissionPct('8');
                  setPartnerCommissionPct('6.5');
                  setDriverPlatformFeePct('5');
                  setGstOnFeesPct('18');
                  setCommissionPreviewSaved(false);
                }}
              >
                Reset Provisional Defaults
              </Button>
            </div>
          </div>
        </Card>
      )}

      {(activeModule === 'users' || activeModule === 'owners') && (
        <Card
          padding="lg"
          header={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                {activeModule === 'users'
                  ? 'Users & Drivers Directory (Sample Preview)'
                  : 'Owners & Business Partners Directory (Sample Preview)'}
              </h2>
              <Badge variant="warning" showIcon={false}>
                Placeholder Records
              </Badge>
            </div>
          }
        >
          <div className="space-y-3">
            {SAMPLE_USERS.filter((u) =>
              activeModule === 'owners' ? u.role !== 'Driver' : true
            ).map((user) => (
              <div
                key={user.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">
                    {user.name}{' '}
                    <span className="font-mono text-xs text-[var(--spotza-text-secondary)]">
                      ({user.id})
                    </span>
                  </p>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    {user.role} · {user.city}
                  </p>
                </div>
                <Badge
                  variant={user.status === 'Verified' ? 'success' : 'warning'}
                  showIcon={false}
                >
                  {user.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeModule === 'listings' && (
        <Card
          padding="lg"
          header={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Parking Listing Review Queue (Sample Preview)
              </h2>
              <Badge variant="warning" showIcon={false}>
                2 Sample Pending
              </Badge>
            </div>
          }
        >
          <div className="space-y-3">
            {SAMPLE_LISTING_QUEUE.map((listing) => (
              <div
                key={listing.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">
                    {listing.title}
                  </p>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    Operator: {listing.operator} · {listing.bays} bays · {listing.rate}
                  </p>
                </div>
                <Badge variant="warning" showIcon={false}>
                  {listing.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeModule === 'bookings' && (
        <Card
          padding="lg"
          header={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Bookings &amp; Settlement Ledger (Sample Preview)
              </h2>
              <Badge variant="warning" showIcon={false}>
                Placeholder Transactions
              </Badge>
            </div>
          }
        >
          <div className="space-y-3">
            {SAMPLE_TRANSACTIONS.map((tx) => (
              <div
                key={tx.ref}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-4 text-sm"
              >
                <div>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">
                    {tx.ref} · {tx.listing}
                  </p>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    Gross: {formatCurrency(tx.gross, 'INR')} · Provisional fee:{' '}
                    {formatCurrency(tx.commission, 'INR')}
                  </p>
                </div>
                <Badge variant="info" showIcon={false}>
                  {tx.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {(activeModule === 'disputes' ||
        activeModule === 'analytics' ||
        activeModule === 'settings') && (
        <Card
          padding="lg"
          header={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                {activeModule === 'disputes'
                  ? 'Complaints & Dispute Management (Sample Preview)'
                  : activeModule === 'analytics'
                    ? 'Occupancy & Utilization Analytics (Sample Preview)'
                    : 'Platform Settings & Feature Controls'}
              </h2>
              <Badge variant="info" showIcon={false}>
                {activeModule === 'settings' ? 'Connected View Available' : 'Placeholder View'}
              </Badge>
            </div>
          }
        >
          <div className="space-y-4 text-sm text-[var(--spotza-text-secondary)]">
            {activeModule === 'disputes' && (
              <p>
                0 open live disputes loaded. Once support-ticket and booking
                dispute tables are deployed in Supabase, admins will review
                check-in access reports, refund claims, and resolution notes
                here.
              </p>
            )}
            {activeModule === 'analytics' && (
              <p>
                Sample Delhi NCR demand visualization placeholder: Peak weekday
                utilization occurs between 09:30 AM and 06:30 PM across Nehru
                Place commercial blocks. Live occupancy heatmaps require
                booking-aggregation SQL views.
              </p>
            )}
            {activeModule === 'settings' && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p>
                  Manage paid map provider flags, geocoding API cost controls,
                  and future feature flags via the dedicated Feature Controls
                  page.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(ADMIN_ROUTES.FEATURES)}
                >
                  Open Feature &amp; Map Controls
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Operational Modules Grid */}
      <section aria-label="Administrative modules" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
            Administrative Management Modules
          </h2>
          <span className="text-xs text-[var(--spotza-text-secondary)]">
            Select any module card to inspect its preview panel
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card
            padding="md"
            className="cursor-pointer transition-all hover:border-[var(--spotza-emerald)] hover:shadow-sm"
            onClick={() => navigate(ADMIN_ROUTES.FEATURES)}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-mint)]">
                  <Shield className="h-5 w-5 text-[var(--spotza-emerald)]" />
                </div>
                <Badge variant="success">Interactive</Badge>
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Feature Availability &amp; Cost Controls
                </h3>
                <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                  Manage paid map provider flags, geocoding proxies, and feature
                  toggles with fail-closed backend enforcement.
                </p>
              </div>
            </div>
          </Card>

          <Card
            padding="md"
            className="cursor-pointer transition-all hover:border-[var(--spotza-emerald)] hover:shadow-sm"
            onClick={() => setActiveModule('commission')}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-mint)]">
                  <Percent className="h-5 w-5 text-[var(--spotza-emerald)]" />
                </div>
                <Badge variant="warning" showIcon={false}>
                  Provisional UI
                </Badge>
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Provisional Commission Configuration
                </h3>
                <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                  Preview and adjust configurable owner, partner, and driver
                  platform fee rates before billing finalization.
                </p>
              </div>
            </div>
          </Card>

          <Card
            padding="md"
            className="cursor-pointer transition-all hover:border-[var(--spotza-emerald)] hover:shadow-sm"
            onClick={() => setActiveModule('listings')}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)]">
                  <Building2 className="h-5 w-5 text-[var(--spotza-emerald)]" />
                </div>
                <Badge variant="warning" showIcon={false}>
                  Sample Queue
                </Badge>
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Parking Listing Review &amp; Approval
                </h3>
                <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                  Review owner/partner entrance pins, photographs, and pricing
                  rules before marketplace publication.
                </p>
              </div>
            </div>
          </Card>

          <Card
            padding="md"
            className="cursor-pointer transition-all hover:border-[var(--spotza-emerald)] hover:shadow-sm"
            onClick={() => setActiveModule('analytics')}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)]">
                  <BarChart3 className="h-5 w-5 text-[var(--spotza-emerald)]" />
                </div>
                <Badge variant="info" showIcon={false}>
                  Sample Preview
                </Badge>
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Occupancy &amp; Utilization Analytics
                </h3>
                <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                  Inspect bay occupancy previews, upcoming reservations, and
                  Delhi NCR locality demand curves.
                </p>
              </div>
            </div>
          </Card>

          <Card
            padding="md"
            className="cursor-pointer transition-all hover:border-[var(--spotza-emerald)] hover:shadow-sm"
            onClick={() => setActiveModule('bookings')}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)]">
                  <CalendarCheck className="h-5 w-5 text-[var(--spotza-emerald)]" />
                </div>
                <Badge variant="info" showIcon={false}>
                  Sample Ledger
                </Badge>
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Bookings &amp; Payment Ledger
                </h3>
                <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                  Audit transaction references, webhook states, refunds, and
                  concurrency-safe reservation locks.
                </p>
              </div>
            </div>
          </Card>

          <Card
            padding="md"
            className="cursor-pointer transition-all hover:border-[var(--spotza-emerald)] hover:shadow-sm"
            onClick={() => setActiveModule('disputes')}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)]">
                  <MessageSquare className="h-5 w-5 text-[var(--spotza-emerald)]" />
                </div>
                <Badge variant="default" showIcon={false}>
                  Preview Ready
                </Badge>
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Complaints &amp; Dispute Management
                </h3>
                <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                  Resolve driver access issues, parking disputes, and
                  cancellation inquiries with internal notes.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Honest Frontend Stabilization vs Backend Readiness Overview */}
      <Card
        header={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[var(--spotza-emerald)]" />
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Platform Architecture &amp; Integration Status
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(AUTH_ROUTES.ROLE_SELECTION)}
            >
              Role Selection
            </Button>
          </div>
        }
      >
        <div className="grid gap-3 text-sm text-[var(--spotza-text-secondary)] sm:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--spotza-emerald)]" />
            <div>
              <p className="font-bold text-[var(--spotza-deep-forest)]">
                Frontend Architecture Stabilized
              </p>
              <p className="text-xs">
                Strict TypeScript models, ErrorBoundary protection, 404 route
                handling, RoleGuard admin protection, and responsive workspaces
                are active.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-3">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold text-[var(--spotza-deep-forest)]">
                Database Migrations &amp; RLS Pending
              </p>
              <p className="text-xs">
                PostgreSQL tables, exclusion constraints, exact-location privacy
                views, and live admin operational queries await schema execution.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold text-[var(--spotza-deep-forest)]">
                Payment Gateway &amp; Payouts Pending
              </p>
              <p className="text-xs">
                Driver checkout and owner/partner earnings ledgers operate in UI
                preview mode until payment webhooks and settlement APIs connect.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--spotza-emerald)]" />
            <div>
              <p className="font-bold text-[var(--spotza-deep-forest)]">
                Map &amp; Cost-Control Fail-Safe Active
              </p>
              <p className="text-xs">
                Paid map and geocoding providers stay disabled until both
                database feature flags and public environment keys are configured.
              </p>
            </div>
          </div>
        </div>
      </Card>
    </Container>
  );
}
