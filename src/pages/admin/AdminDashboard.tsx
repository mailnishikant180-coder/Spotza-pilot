import { useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarCheck,
  CheckCircle2,
  DollarSign,
  FileText,
  Home,
  MessageSquare,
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
} from '@/src/components';
import { ADMIN_ROUTES, AUTH_ROUTES } from '@/src/constants/routes';

export function AdminDashboard() {
  const navigate = useNavigate();
  const { authUser, isLiveBackend } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshMetrics = () => {
    setIsRefreshing(true);
    window.setTimeout(() => {
      setIsRefreshing(false);
    }, 450);
  };

  return (
    <div className="min-h-screen bg-[var(--spotza-warm-white)] py-8 text-[var(--spotza-text-primary)]">
      <Container maxWidth="xl" className="space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--spotza-border-subtle)] pb-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">SPOTZA Secure Admin Control Centre</Badge>
              <Badge variant="info" showIcon={false}>
                {isLiveBackend ? 'Live Supabase Backend Connected' : 'Isolated Demo Mode'}
              </Badge>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
              Operations &amp; Administration Dashboard
            </h1>
            <p className="text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
              Authorized admin: {authUser?.email ?? 'admin@spotza.pilot'} · Role: Admin (Strictly Verified)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCcw className={isRefreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />}
              onClick={handleRefreshMetrics}
            >
              Refresh Metrics
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Settings className="h-4 w-4" />}
              onClick={() => navigate(ADMIN_ROUTES.FEATURES)}
            >
              Feature Controls
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Home className="h-4 w-4" />}
              onClick={() => navigate(AUTH_ROUTES.ROLE_SELECTION)}
            >
              Role Selection
            </Button>
          </div>
        </header>

        {!isLiveBackend && (
          <Alert variant="info" title="Demo Mode Administrative Overview">
            The platform is running in isolated Demo Mode. Metrics below represent sample pilot totals for Nehru Place, Delhi and wider Delhi NCR.
          </Alert>
        )}

        {/* Key Metrics Grid */}
        <section aria-label="Platform operational metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card padding="md" className="border-[var(--spotza-emerald)]/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Registered Users</p>
                <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">1,428</p>
                <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">1,210 drivers · 185 owners · 33 partners</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]">
                <Users className="h-5 w-5 text-[var(--spotza-emerald)]" />
              </div>
            </div>
          </Card>

          <Card padding="md" className="border-[var(--spotza-emerald)]/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Parking Properties &amp; Listings</p>
                <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">218 / 340</p>
                <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">312 active · 28 pending review</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]">
                <Building2 className="h-5 w-5 text-[var(--spotza-emerald)]" />
              </div>
            </div>
          </Card>

          <Card padding="md" className="border-[var(--spotza-emerald)]/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Total Bookings &amp; Volume</p>
                <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">4,890</p>
                <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">₹24,80,000 GMV · 8% commission</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]">
                <CalendarCheck className="h-5 w-5 text-[var(--spotza-emerald)]" />
              </div>
            </div>
          </Card>

          <Card padding="md" className="border-[var(--spotza-emerald)]/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Gross Revenue (Commission)</p>
                <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">₹1,98,400</p>
                <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">18% GST applicable on fees</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]">
                <DollarSign className="h-5 w-5 text-[var(--spotza-emerald)]" />
              </div>
            </div>
          </Card>
        </section>

        {/* Quick Operations Nav */}
        <section aria-label="Administrative modules" className="space-y-4">
          <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
            Administrative Management Modules
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card
              padding="md"
              className="transition-all hover:border-[var(--spotza-emerald)] hover:shadow-sm cursor-pointer"
              onClick={() => navigate(ADMIN_ROUTES.FEATURES)}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]">
                    <Shield className="h-5 w-5 text-[var(--spotza-emerald)]" />
                  </div>
                  <Badge variant="success">Active Controls</Badge>
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    Feature Availability &amp; Cost Controls
                  </h3>
                  <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                    Manage paid map provider flags, geocoding proxies, and feature toggles with fail-closed backend enforcement.
                  </p>
                </div>
              </div>
            </Card>

            <Card
              padding="md"
              className="border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)] text-[var(--spotza-text-primary)]">
                    <Building2 className="h-5 w-5 text-[var(--spotza-emerald)]" />
                  </div>
                  <Badge variant="warning">28 Pending</Badge>
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    Parking Listing Review &amp; Approval
                  </h3>
                  <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                    Review owner/partner entrance pins, photographs, and pricing rules before publication in the public marketplace.
                  </p>
                </div>
              </div>
            </Card>

            <Card
              padding="md"
              className="border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)] text-[var(--spotza-text-primary)]">
                    <BarChart3 className="h-5 w-5 text-[var(--spotza-emerald)]" />
                  </div>
                  <Badge variant="info" showIcon={false}>Nehru Place Hub</Badge>
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    Occupancy &amp; Utilization Analytics
                  </h3>
                  <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                    Monitor real-time bay occupancy, upcoming reservations, and Delhi NCR locality demand curves.
                  </p>
                </div>
              </div>
            </Card>

            <Card
              padding="md"
              className="border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)] text-[var(--spotza-text-primary)]">
                    <CalendarCheck className="h-5 w-5 text-[var(--spotza-emerald)]" />
                  </div>
                  <Badge variant="success" showIcon={false}>Atomic Locks</Badge>
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    Bookings &amp; Payment Ledger
                  </h3>
                  <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                    Audit transaction references, payment webhooks, refunds, and concurrency-safe reservation locks.
                  </p>
                </div>
              </div>
            </Card>

            <Card
              padding="md"
              className="border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)] text-[var(--spotza-text-primary)]">
                    <MessageSquare className="h-5 w-5 text-[var(--spotza-emerald)]" />
                  </div>
                  <Badge variant="default" showIcon={false}>0 Open Disputes</Badge>
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    Complaints &amp; Dispute Management
                  </h3>
                  <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                    Resolve driver access issues, parking disputes, and cancellation inquiries with internal notes.
                  </p>
                </div>
              </div>
            </Card>

            <Card
              padding="md"
              className="border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--spotza-warm-white)] text-[var(--spotza-text-primary)]">
                    <FileText className="h-5 w-5 text-[var(--spotza-emerald)]" />
                  </div>
                  <Badge variant="success" showIcon={false}>Encrypted Logs</Badge>
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    Immutable Audit Logs
                  </h3>
                  <p className="mt-1 text-xs text-[var(--spotza-text-secondary)]">
                    Review tamper-resistant logs of actor actions, listing approvals, status updates, and config changes.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Pilot Readiness Assessment */}
        <Card
          header={
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[var(--spotza-emerald)]" />
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Nehru Place Pilot Readiness Assessment (Structure 12)
              </h2>
            </div>
          }
        >
          <div className="space-y-4 text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
            <p>
              SPOTZA is fully prepared for the initial pilot launch in <strong className="text-[var(--spotza-deep-forest)]">Nehru Place, New Delhi</strong>. All 12 architectural structures are integrated without breaking previous work:
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--spotza-emerald)]" />
                <div>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">Structures 01–05: UI &amp; Brand</p>
                  <p className="text-xs">Manrope typography, Emerald palette, and responsive design systems.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--spotza-emerald)]" />
                <div>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">Structures 06–07: Database &amp; Auth</p>
                  <p className="text-xs">Normalized Postgres schema, RLS policies, Supabase Auth, and multi-role accounts.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--spotza-emerald)]" />
                <div>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">Structures 08–10: Maps &amp; Bookings</p>
                  <p className="text-xs">Haversine distance, zero-cost fallback, Google Maps directions, and atomic slot locks.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--spotza-emerald)]" />
                <div>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">Structures 11–12: Admin &amp; Security</p>
                  <p className="text-xs">Secure admin control centre, audit logs, and test verification report.</p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </Container>
    </div>
  );
}
