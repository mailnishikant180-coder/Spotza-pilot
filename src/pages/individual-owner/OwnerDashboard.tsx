import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarCheck2,
  DollarSign,
  Home,
  MapPin,
  Plus,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
  Select,
} from '@/src/components';
import { OWNER_ROUTES } from '@/src/constants/routes';
import { DEMO_HOST_BOOKINGS, DEMO_OWNER_LISTINGS } from '@/src/data/hostDemoData';
import type { OwnerParkingListing } from '@/src/types/account';
import { cn } from '@/src/utils/cn';

type OwnerDashboardTab = 'listings' | 'bookings' | 'earnings';

export function OwnerDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { account, customerProfile, ownerProfile } = useAuth();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<OwnerDashboardTab>(
    initialTab === 'bookings' || initialTab === 'earnings'
      ? initialTab
      : 'listings'
  );
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isAddSpaceModalOpen, setIsAddSpaceModalOpen] = useState(false);

  const [listings, setListings] = useState<OwnerParkingListing[]>(() =>
    DEMO_OWNER_LISTINGS.filter(
      (item) => item.ownerAccountId === account?.accountId
    )
  );
  const [newTitle, setNewTitle] = useState('');
  const [newArea, setNewArea] = useState('');
  const [newRate, setNewRate] = useState('3.50');
  const [newCoverage, setNewCoverage] = useState<'covered' | 'uncovered'>(
    'covered'
  );

  const ownerListings = useMemo(
    () =>
      listings.filter((item) => item.ownerAccountId === account?.accountId),
    [listings, account?.accountId]
  );

  const ownerBookings = useMemo(
    () =>
      DEMO_HOST_BOOKINGS.filter(
        (item) =>
          item.accountId === account?.accountId &&
          item.roleScope === 'individual-owner'
      ),
    [account?.accountId]
  );

  const estimatedMonthlyTotal = useMemo(
    () =>
      ownerListings.reduce((sum, item) => sum + item.monthlyEstimate, 0),
    [ownerListings]
  );

  const handleTabChange = (tab: OwnerDashboardTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const handleAddDemoListing = () => {
    if (!account || !newTitle.trim() || !newArea.trim()) {
      return;
    }
    const hourly = Math.max(1, Number(newRate) || 3);
    const created: OwnerParkingListing = {
      id: `own-list-${Date.now()}`,
      ownerAccountId: account.accountId,
      title: newTitle.trim(),
      area: newArea.trim(),
      address: `${newArea.trim()} (Demo Address)`,
      hourlyRate: hourly,
      dailyCap: Number((hourly * 6).toFixed(2)),
      coverage: newCoverage,
      listingStatusLabel: 'Demo Active',
      monthlyEstimate: Math.round(hourly * 60),
    };
    setListings((prev) => [created, ...prev]);
    setNewTitle('');
    setNewArea('');
    setIsAddSpaceModalOpen(false);
  };

  return (
    <Container maxWidth="xl" className="space-y-6 py-6 sm:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Individual Owner</Badge>
            <Badge variant="info" showIcon={false}>
              Account: {account?.accountId}
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            OwnerDashboard
          </h1>
          <p className="text-sm text-[var(--spotza-text-secondary)]">
            {customerProfile?.fullName} · {ownerProfile?.displayLabel}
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
            onClick={() => navigate(OWNER_ROUTES.PROFILE)}
          >
            Owner Profile
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsAddSpaceModalOpen(true)}
          >
            Add Demo Space
          </Button>
        </div>
      </div>

      <Alert variant="info" title="Account-Scoped Owner Preview">
        Listings, bookings, and payout summaries are filtered strictly by{' '}
        <strong>{account?.accountId}</strong> so one owner&apos;s listings are
        never exposed to another account. Real verification and payouts connect
        in Structure 06/07.
      </Alert>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
              Listed Parking Spaces
            </span>
            <Home className="h-4 w-4 text-[var(--spotza-emerald)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {ownerListings.length}
          </p>
          <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
            Scoped to {account?.accountId}
          </p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
              Owner Demo Bookings
            </span>
            <CalendarCheck2 className="h-4 w-4 text-[var(--spotza-emerald)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {ownerBookings.length}
          </p>
          <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
            Active, upcoming &amp; completed demos
          </p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
              Estimated Monthly Preview
            </span>
            <DollarSign className="h-4 w-4 text-[var(--spotza-emerald)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            ${estimatedMonthlyTotal.toFixed(2)}
          </p>
          <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
            Demo estimate only
          </p>
        </Card>
      </div>

      <div
        role="tablist"
        aria-label="Owner dashboard sections"
        className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-1"
      >
        {(
          [
            { id: 'listings', label: `Listings (${ownerListings.length})` },
            { id: 'bookings', label: `Bookings (${ownerBookings.length})` },
            { id: 'earnings', label: 'Earnings Preview' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => handleTabChange(tab.id)}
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

      {activeTab === 'listings' && (
        <section aria-label="Owner demo parking listings" className="grid gap-4 md:grid-cols-2">
          {ownerListings.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                title="No owner spaces listed yet"
                description="Add a demo residential or private bay to preview listing management."
              />
            </div>
          ) : (
            ownerListings.map((listing) => (
              <Card
                key={listing.id}
                header={
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                        {listing.title}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--spotza-text-secondary)]">
                        <MapPin className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
                        {listing.address}
                      </p>
                    </div>
                    <Badge variant="success">{listing.listingStatusLabel}</Badge>
                  </div>
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--spotza-text-secondary)]">
                  <span>
                    {listing.coverage === 'covered' ? 'Covered' : 'Uncovered'} ·
                    Owner ID: {listing.ownerAccountId}
                  </span>
                  <span className="text-sm font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                    ${listing.hourlyRate.toFixed(2)}/hr · Cap $
                    {listing.dailyCap.toFixed(2)}
                  </span>
                </div>
              </Card>
            ))
          )}
        </section>
      )}

      {activeTab === 'bookings' && (
        <section aria-label="Owner booking records" className="grid gap-4 md:grid-cols-2">
          {ownerBookings.map((booking) => (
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

      {activeTab === 'earnings' && (
        <Card
          header={
            <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
              Owner Earnings Placeholder
            </h2>
          }
        >
          <div className="space-y-2 text-sm text-[var(--spotza-text-secondary)]">
            <p>
              Estimated monthly demo potential across {ownerListings.length}{' '}
              listed spaces:{' '}
              <strong className="text-[var(--spotza-deep-forest)]">
                ${estimatedMonthlyTotal.toFixed(2)}
              </strong>
            </p>
            <p className="text-xs">{ownerProfile?.payoutSchedulePlaceholder}</p>
          </div>
        </Card>
      )}

      <Modal
        isOpen={isAddSpaceModalOpen}
        onClose={() => setIsAddSpaceModalOpen(false)}
        title="Add Demo Owner Parking Space"
        description={`Associated with account ${account?.accountId ?? ''}`}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddSpaceModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!newTitle.trim() || !newArea.trim()}
              onClick={handleAddDemoListing}
            >
              Save Demo Space
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Space Title"
            placeholder="e.g. Oakridge Covered Driveway"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <Input
            label="Neighborhood / Area"
            placeholder="e.g. Midtown Core"
            value={newArea}
            onChange={(e) => setNewArea(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Hourly Rate ($)"
              type="number"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
            />
            <Select
              label="Coverage"
              options={[
                { value: 'covered', label: 'Covered' },
                { value: 'uncovered', label: 'Uncovered' },
              ]}
              value={newCoverage}
              onChange={(e) =>
                setNewCoverage(e.target.value as 'covered' | 'uncovered')
              }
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
