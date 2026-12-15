import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CalendarCheck2,
  DollarSign,
  Plus,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import { RoleSwitcherModal } from '@/src/app/RoleSwitcherModal';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
  Input,
  Modal,
} from '@/src/components';
import { BUSINESS_ROUTES } from '@/src/constants/routes';
import {
  DEMO_BUSINESS_PROPERTIES,
  DEMO_HOST_BOOKINGS,
} from '@/src/data/hostDemoData';
import type { BusinessProperty } from '@/src/types/account';
import { cn } from '@/src/utils/cn';

type BusinessTab = 'properties' | 'bookings' | 'revenue';

export function BusinessDashboard() {
  const navigate = useNavigate();
  const { account, businessProfile, customerProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<BusinessTab>('properties');
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isAddPropertyModalOpen, setIsAddPropertyModalOpen] = useState(false);

  const [properties, setProperties] = useState<BusinessProperty[]>(() =>
    DEMO_BUSINESS_PROPERTIES.filter(
      (prop) => prop.partnerAccountId === account?.accountId
    )
  );
  const [newPropName, setNewPropName] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newBays, setNewBays] = useState('30');
  const [newRate, setNewRate] = useState('4.50');

  const partnerProperties = useMemo(
    () =>
      properties.filter((prop) => prop.partnerAccountId === account?.accountId),
    [properties, account?.accountId]
  );

  const partnerBookings = useMemo(
    () =>
      DEMO_HOST_BOOKINGS.filter(
        (item) =>
          item.accountId === account?.accountId &&
          item.roleScope === 'business-partner'
      ),
    [account?.accountId]
  );

  const totalBays = useMemo(
    () => partnerProperties.reduce((sum, prop) => sum + prop.totalBaysDemo, 0),
    [partnerProperties]
  );

  const monthlyRevenueEstimate = useMemo(
    () =>
      partnerProperties.reduce(
        (sum, prop) => sum + prop.monthlyRevenueEstimate,
        0
      ),
    [partnerProperties]
  );

  const handleAddDemoProperty = () => {
    if (!account || !newPropName.trim() || !newDistrict.trim()) {
      return;
    }
    const bays = Math.max(5, Number(newBays) || 20);
    const rate = Math.max(1, Number(newRate) || 4);
    const created: BusinessProperty = {
      id: `biz-prop-${Date.now()}`,
      partnerAccountId: account.accountId,
      propertyName: newPropName.trim(),
      district: newDistrict.trim(),
      totalBaysDemo: bays,
      hourlyBaseRate: rate,
      propertyStatusLabel: 'Demo Onboarding',
      monthlyRevenueEstimate: Math.round(bays * rate * 18),
    };
    setProperties((prev) => [created, ...prev]);
    setNewPropName('');
    setNewDistrict('');
    setIsAddPropertyModalOpen(false);
  };

  return (
    <Container maxWidth="xl" className="space-y-6 py-6 sm:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Business Partner</Badge>
            <Badge variant="info" showIcon={false}>
              Account: {account?.accountId}
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            BusinessDashboard
          </h1>
          <p className="text-sm text-[var(--spotza-text-secondary)]">
            {businessProfile?.businessName} · Managed by{' '}
            {customerProfile?.fullName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            leftIcon={
              <ArrowLeftRight className="h-4 w-4 text-[var(--spotza-emerald)]" />
            }
            onClick={() => setIsRoleModalOpen(true)}
          >
            Switch Role
          </Button>
          <Button
            variant="outline"
            size="sm"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={() => navigate(BUSINESS_ROUTES.PROFILE)}
          >
            Business Profile
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsAddPropertyModalOpen(true)}
          >
            Add Demo Property
          </Button>
        </div>
      </div>

      <Alert variant="info" title="Account-Scoped Partner Preview">
        Commercial properties and partner booking records are keyed strictly to{' '}
        <strong>{account?.accountId}</strong>. Other partner accounts remain
        isolated. Backend verification and commercial payouts connect in
        Structure 06/07.
      </Alert>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
              Managed Properties
            </span>
            <Building2 className="h-4 w-4 text-[var(--spotza-emerald)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {partnerProperties.length}
          </p>
          <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
            {totalBays} total demo bays
          </p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
              Partner Demo Bookings
            </span>
            <CalendarCheck2 className="h-4 w-4 text-[var(--spotza-emerald)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {partnerBookings.length}
          </p>
          <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
            Sample commercial reservations
          </p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
              Estimated Monthly Projection
            </span>
            <DollarSign className="h-4 w-4 text-[var(--spotza-emerald)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            ${monthlyRevenueEstimate.toLocaleString()}
          </p>
          <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
            Demo estimate only
          </p>
        </Card>
      </div>

      <div
        role="tablist"
        aria-label="Business dashboard sections"
        className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-1"
      >
        {(
          [
            {
              id: 'properties',
              label: `Managed Properties (${partnerProperties.length})`,
            },
            {
              id: 'bookings',
              label: `Partner Bookings (${partnerBookings.length})`,
            },
            { id: 'revenue', label: 'Operations Summary' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors sm:text-sm',
              activeTab === tab.id
                ? 'bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]'
                : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'properties' && (
        <section
          aria-label="Managed commercial properties"
          className="grid gap-4 md:grid-cols-2"
        >
          {partnerProperties.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                title="No commercial properties yet"
                description="Add a demo parking property to inspect commercial bay management."
              />
            </div>
          ) : (
            partnerProperties.map((prop) => (
              <Card
                key={prop.id}
                header={
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                        {prop.propertyName}
                      </h2>
                      <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
                        {prop.district} · Partner ID: {prop.partnerAccountId}
                      </p>
                    </div>
                    <Badge
                      variant={
                        prop.propertyStatusLabel === 'Demo Operational'
                          ? 'success'
                          : 'warning'
                      }
                    >
                      {prop.propertyStatusLabel}
                    </Badge>
                  </div>
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--spotza-text-secondary)]">
                  <span className="tabular-nums">
                    {prop.totalBaysDemo} demo bays · Base $
                    {prop.hourlyBaseRate.toFixed(2)}/hr
                  </span>
                  <span className="text-sm font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                    Est. ${prop.monthlyRevenueEstimate.toLocaleString()}/mo
                  </span>
                </div>
              </Card>
            ))
          )}
        </section>
      )}

      {activeTab === 'bookings' && (
        <section
          aria-label="Business partner demo bookings"
          className="grid gap-4 md:grid-cols-2"
        >
          {partnerBookings.map((booking) => (
            <Card
              key={booking.id}
              header={
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    {booking.spaceName}
                  </h2>
                  <Badge
                    variant={
                      booking.status === 'active'
                        ? 'success'
                        : booking.status === 'upcoming'
                          ? 'info'
                          : 'default'
                    }
                  >
                    {booking.statusLabel}
                  </Badge>
                </div>
              }
            >
              <div className="flex items-center justify-between text-xs text-[var(--spotza-text-secondary)]">
                <span>
                  {booking.dateLabel} · {booking.timeRangeLabel} (
                  {booking.vehicleCategoryLabel})
                </span>
                <span className="text-sm font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                  Est. ${booking.estimatedPayout.toFixed(2)}
                </span>
              </div>
            </Card>
          ))}
        </section>
      )}

      {activeTab === 'revenue' && (
        <Card
          header={
            <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
              Property Management &amp; Operations Placeholder
            </h2>
          }
        >
          <div className="space-y-2 text-sm text-[var(--spotza-text-secondary)]">
            <p>
              <strong className="text-[var(--spotza-deep-forest)]">
                Management Scope:
              </strong>{' '}
              {businessProfile?.managementScope}
            </p>
            <p>
              <strong className="text-[var(--spotza-deep-forest)]">
                Business Status:
              </strong>{' '}
              {businessProfile?.businessAccountStatusPlaceholder}
            </p>
            <p className="text-xs">{businessProfile?.registrationPlaceholder}</p>
          </div>
        </Card>
      )}

      <Modal
        isOpen={isAddPropertyModalOpen}
        onClose={() => setIsAddPropertyModalOpen(false)}
        title="Add Demo Commercial Property"
        description={`Associated with partner account ${account?.accountId ?? ''}`}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddPropertyModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!newPropName.trim() || !newDistrict.trim()}
              onClick={handleAddDemoProperty}
            >
              Save Demo Property
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Property Name"
            placeholder="e.g. Midtown North Commercial Lot"
            value={newPropName}
            onChange={(e) => setNewPropName(e.target.value)}
          />
          <Input
            label="District"
            placeholder="e.g. Midtown Core"
            value={newDistrict}
            onChange={(e) => setNewDistrict(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Total Demo Bays"
              type="number"
              value={newBays}
              onChange={(e) => setNewBays(e.target.value)}
            />
            <Input
              label="Base Hourly Rate ($)"
              type="number"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </Container>
  );
}
