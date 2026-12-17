import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  DollarSign,
  Edit3,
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
  OwnerLocationEditor,
  Select,
  type ConfirmedOwnerLocationValue,
} from '@/src/components';
import { OWNER_ROUTES } from '@/src/constants/routes';
import { DEMO_HOST_BOOKINGS, DEMO_OWNER_LISTINGS } from '@/src/data/hostDemoData';
import { DEMO_PRIMARY_ACCOUNT_ID } from '@/src/services/authService';
import {
  createParkingListing,
  createParkingProperty,
  getOwnerProperties,
  updateParkingProperty,
} from '@/src/services';
import type { OwnerParkingListing } from '@/src/types/account';
import type { ParkingPropertyRow } from '@/src/types/database';
import { cn } from '@/src/utils/cn';

type OwnerDashboardTab = 'listings' | 'bookings' | 'earnings';

interface OwnerListingWithCoordinates extends OwnerParkingListing {
  latitude?: number | null;
  longitude?: number | null;
  locality?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  landmark?: string;
  streetAddress?: string;
  entranceDescription?: string;
  locationConfirmed?: boolean;
}

export interface OwnerDashboardProps {
  initialTab?: OwnerDashboardTab;
  openAddModalOnMount?: boolean;
}

export function OwnerDashboard({
  initialTab: propInitialTab,
  openAddModalOnMount = false,
}: OwnerDashboardProps = {}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { account, authUser, isLiveBackend, customerProfile, ownerProfile } =
    useAuth();

  const queryTab = searchParams.get('tab');
  const resolvedInitialTab: OwnerDashboardTab =
    propInitialTab ??
    (queryTab === 'bookings' || queryTab === 'earnings' ? queryTab : 'listings');

  const [activeTab, setActiveTab] =
    useState<OwnerDashboardTab>(resolvedInitialTab);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isAddSpaceModalOpen, setIsAddSpaceModalOpen] = useState(
    openAddModalOnMount
  );
  const [editingProperty, setEditingProperty] =
    useState<ParkingPropertyRow | null>(null);

  useEffect(() => {
    if (propInitialTab) {
      setActiveTab(propInitialTab);
    } else if (
      queryTab === 'listings' ||
      queryTab === 'bookings' ||
      queryTab === 'earnings'
    ) {
      setActiveTab(queryTab);
    }
  }, [propInitialTab, queryTab]);

  useEffect(() => {
    if (openAddModalOnMount) {
      setIsAddSpaceModalOpen(true);
    }
  }, [openAddModalOnMount]);
  const [editingDemoId, setEditingDemoId] = useState<string | null>(null);

  const [liveProperties, setLiveProperties] = useState<
    readonly ParkingPropertyRow[]
  >([]);
  const [liveLoadError, setLiveLoadError] = useState<string | null>(null);
  const [isLoadingLive, setIsLoadingLive] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  const [listings, setListings] = useState<OwnerListingWithCoordinates[]>(() =>
    DEMO_OWNER_LISTINGS.filter(
      (item) => item.ownerAccountId === account?.accountId
    )
  );
  const [newTitle, setNewTitle] = useState('');
  const [newRate, setNewRate] = useState('3.50');
  const [newCoverage, setNewCoverage] = useState<'covered' | 'uncovered'>(
    'covered'
  );
  const [locationDraft, setLocationDraft] =
    useState<ConfirmedOwnerLocationValue | null>(null);

  const loadOwnerLiveProperties = useCallback(async () => {
    if (!isLiveBackend || !authUser) {
      setLiveProperties([]);
      setLiveLoadError(null);
      return;
    }
    setIsLoadingLive(true);
    setLiveLoadError(null);
    const res = await getOwnerProperties(authUser.id);
    setIsLoadingLive(false);
    if (res.ok) {
      setLiveProperties(
        res.data.filter((prop) => prop.business_profile_id === null)
      );
    } else {
      setLiveProperties([]);
      setLiveLoadError(res.error.message);
    }
  }, [authUser, isLiveBackend]);

  useEffect(() => {
    void loadOwnerLiveProperties();
  }, [loadOwnerLiveProperties]);

  const ownerListings = useMemo(
    () =>
      listings.filter((item) => item.ownerAccountId === account?.accountId),
    [listings, account?.accountId]
  );

  const ownerBookings = useMemo(() => {
    const targetAccountId = isLiveBackend
      ? DEMO_PRIMARY_ACCOUNT_ID
      : account?.accountId;
    return DEMO_HOST_BOOKINGS.filter(
      (item) =>
        item.accountId === targetAccountId &&
        item.roleScope === 'individual-owner'
    );
  }, [account?.accountId, isLiveBackend]);

  const estimatedMonthlyTotal = useMemo(() => {
    if (isLiveBackend) {
      return DEMO_OWNER_LISTINGS.filter(
        (item) => item.ownerAccountId === DEMO_PRIMARY_ACCOUNT_ID
      ).reduce((sum, item) => sum + item.monthlyEstimate, 0);
    }
    return ownerListings.reduce((sum, item) => sum + item.monthlyEstimate, 0);
  }, [isLiveBackend, ownerListings]);

  const handleTabChange = (tab: OwnerDashboardTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const handleLocationChange = useCallback(
    (value: ConfirmedOwnerLocationValue) => {
      setLocationDraft(value);
    },
    []
  );

  const openCreateModal = () => {
    setEditingProperty(null);
    setEditingDemoId(null);
    setNewTitle('');
    setNewRate('3.50');
    setNewCoverage('covered');
    setLocationDraft(null);
    setSaveFeedback(null);
    setIsAddSpaceModalOpen(true);
  };

  const openEditLiveProperty = (prop: ParkingPropertyRow) => {
    setEditingProperty(prop);
    setEditingDemoId(null);
    setNewTitle(prop.property_name);
    setLocationDraft({
      address: {
        country: prop.country,
        state: prop.state,
        city: prop.city,
        locality: prop.locality,
        streetAddress: prop.street_address,
        buildingName: prop.building_name ?? '',
        landmark: prop.landmark ?? '',
        pincode: prop.pincode,
        entranceDescription: prop.parking_entrance_description ?? '',
      },
      coordinates:
        typeof prop.latitude === 'number' && typeof prop.longitude === 'number'
          ? { latitude: prop.latitude, longitude: prop.longitude }
          : null,
      accuracyMeters: prop.location_accuracy_meters,
      locationSource: prop.location_source,
      locationConfirmed: prop.location_confirmed,
    });
    setSaveFeedback(null);
    setIsAddSpaceModalOpen(true);
  };

  const openEditDemoListing = (listing: OwnerListingWithCoordinates) => {
    setEditingProperty(null);
    setEditingDemoId(listing.id);
    setNewTitle(listing.title);
    setNewRate(String(listing.hourlyRate));
    setNewCoverage(listing.coverage);
    setLocationDraft({
      address: {
        country: listing.country ?? 'India',
        state: listing.state ?? 'Delhi',
        city: listing.city ?? 'Delhi',
        locality: listing.locality ?? listing.area,
        streetAddress: listing.streetAddress ?? listing.address,
        landmark: listing.landmark ?? '',
        pincode: listing.pincode ?? '110019',
        entranceDescription: listing.entranceDescription ?? '',
      },
      coordinates:
        typeof listing.latitude === 'number' &&
        typeof listing.longitude === 'number'
          ? { latitude: listing.latitude, longitude: listing.longitude }
          : null,
      accuracyMeters: null,
      locationSource: 'manual',
      locationConfirmed: listing.locationConfirmed ?? false,
    });
    setSaveFeedback(null);
    setIsAddSpaceModalOpen(true);
  };

  const handleSaveListing = async () => {
    setSaveFeedback(null);
    if (!account || !newTitle.trim() || !locationDraft) return;
    if (!locationDraft.locationConfirmed) {
      setSaveFeedback({
        variant: 'error',
        message: 'Confirm the parking entrance location before submitting.',
      });
      return;
    }

    const { address, coordinates, accuracyMeters, locationSource } =
      locationDraft;

    // Live Supabase persistence when authenticated
    if (isLiveBackend && authUser) {
      setIsSaving(true);
      if (editingProperty) {
        const res = await updateParkingProperty(editingProperty.id, {
          property_name: newTitle.trim(),
          country: address.country.trim(),
          state: address.state.trim(),
          city: address.city.trim(),
          locality: address.locality.trim(),
          street_address: (address.streetAddress ?? '').trim(),
          landmark: address.landmark?.trim() || null,
          pincode: (address.pincode ?? '').trim(),
          parking_entrance_description:
            address.entranceDescription?.trim() || null,
          latitude: coordinates ? coordinates.latitude : null,
          longitude: coordinates ? coordinates.longitude : null,
          location_accuracy_meters: accuracyMeters,
          location_source: locationSource,
          location_confirmed: true,
        });
        setIsSaving(false);
        if (!res.ok) {
          setSaveFeedback({ variant: 'error', message: res.error.message });
          return;
        }
        setSaveFeedback({
          variant: 'success',
          message: 'Parking property location updated in Supabase.',
        });
      } else {
        const propRes = await createParkingProperty({
          owner_user_id: authUser.id,
          property_name: newTitle.trim(),
          property_type: 'private_driveway',
          country: address.country.trim(),
          state: address.state.trim(),
          city: address.city.trim(),
          locality: address.locality.trim(),
          street_address: (address.streetAddress ?? '').trim(),
          landmark: address.landmark?.trim() || null,
          pincode: (address.pincode ?? '').trim(),
          parking_entrance_description:
            address.entranceDescription?.trim() || null,
          latitude: coordinates ? coordinates.latitude : null,
          longitude: coordinates ? coordinates.longitude : null,
          location_accuracy_meters: accuracyMeters,
          location_source: locationSource,
          location_confirmed: true,
        });

        if (!propRes.ok) {
          setIsSaving(false);
          setSaveFeedback({ variant: 'error', message: propRes.error.message });
          return;
        }

        const listingRes = await createParkingListing({
          property_id: propRes.data.id,
          owner_user_id: authUser.id,
          title: newTitle.trim(),
          parking_category: 'private_bay',
          covered: newCoverage === 'covered',
          total_capacity: 1,
          status: 'active',
        });

        setIsSaving(false);
        if (!listingRes.ok) {
          setSaveFeedback({
            variant: 'error',
            message: `Property saved, but listing creation failed: ${listingRes.error.message}`,
          });
          await loadOwnerLiveProperties();
          return;
        }
        setSaveFeedback({
          variant: 'success',
          message:
            'Confirmed parking location and listing saved to Supabase.',
        });
      }

      await loadOwnerLiveProperties();
      setIsAddSpaceModalOpen(false);
      return;
    }

    // Demo Mode fallback
    const hourly = Math.max(1, Number(newRate) || 3);
    const updatedItem: OwnerListingWithCoordinates = {
      id: editingDemoId ?? `own-list-${Date.now()}`,
      ownerAccountId: account.accountId,
      title: newTitle.trim(),
      area: `${address.locality.trim()}, ${address.city.trim()}`,
      address: `${address.locality.trim()}, ${address.city.trim()} (Demo Mode)`,
      hourlyRate: hourly,
      dailyCap: Number((hourly * 6).toFixed(2)),
      coverage: newCoverage,
      listingStatusLabel: 'Demo Active',
      monthlyEstimate: Math.round(hourly * 60),
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
      locality: address.locality.trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      country: address.country.trim(),
      pincode: (address.pincode ?? '').trim(),
      landmark: address.landmark?.trim(),
      streetAddress: (address.streetAddress ?? '').trim(),
      entranceDescription: address.entranceDescription?.trim(),
      locationConfirmed: true,
    };

    setListings((prev) =>
      editingDemoId
        ? prev.map((item) => (item.id === editingDemoId ? updatedItem : item))
        : [updatedItem, ...prev]
    );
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
            Owner Dashboard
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
            onClick={() => navigate(OWNER_ROUTES.EARNINGS)}
          >
            Earnings Ledger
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
            onClick={openCreateModal}
          >
            {isLiveBackend ? 'Add Parking Space' : 'Add Demo Space'}
          </Button>
        </div>
      </div>

      <Alert variant="info" title="Account-Scoped Location & Privacy">
        {isLiveBackend
          ? 'New and edited properties require explicit parking entrance confirmation and save securely to Supabase under your owner account. Exact street numbers stay private from public discovery.'
          : `Demo Mode active for ${account?.accountId}. Entrance pin selection works interactively locally; connect Supabase to persist real owner properties.`}
      </Alert>

      {isLiveBackend && liveLoadError && (
        <Alert variant="warning" title="Supabase Property Query Unavailable">
          {liveLoadError} Database tables may not be migrated yet; preview tabs
          remain functional.
        </Alert>
      )}

      {saveFeedback && (
        <Alert
          variant={saveFeedback.variant}
          title={saveFeedback.variant === 'success' ? 'Saved' : 'Action Required'}
        >
          {saveFeedback.message}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card padding="md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
              Listed Parking Spaces
            </span>
            <Home className="h-4 w-4 text-[var(--spotza-emerald)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {isLiveBackend ? liveProperties.length : ownerListings.length}
          </p>
          <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
            {isLiveBackend ? 'Saved in Supabase' : `Scoped to ${account?.accountId}`}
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
            {
              id: 'listings',
              label: isLiveBackend
                ? `Saved Properties (${liveProperties.length})`
                : `Listings (${ownerListings.length})`,
            },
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
        <section
          aria-label="Owner parking listings"
          className="space-y-6"
        >
          {isLiveBackend && (
            <div className="grid gap-4 md:grid-cols-2">
              {isLoadingLive ? (
                <Card padding="md">
                  <p className="text-sm text-[var(--spotza-text-secondary)]">
                    Loading your saved Supabase parking properties...
                  </p>
                </Card>
              ) : liveProperties.length === 0 ? (
                <div className="md:col-span-2">
                  <EmptyState
                    title="No Supabase parking properties saved yet"
                    description="Click Add Parking Space to enter an address, confirm the entrance pin, and save to PostgreSQL."
                    action={
                      <Button variant="primary" size="sm" onClick={openCreateModal}>
                        Add Parking Space
                      </Button>
                    }
                  />
                </div>
              ) : (
                liveProperties.map((prop) => (
                  <Card
                    key={prop.id}
                    header={
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                            {prop.property_name}
                          </h2>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--spotza-text-secondary)]">
                            <MapPin className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
                            {prop.locality}, {prop.city} {prop.pincode}
                          </p>
                        </div>
                        <Badge
                          variant={prop.location_confirmed ? 'success' : 'warning'}
                        >
                          {prop.location_confirmed ? 'Pin Confirmed' : 'Unconfirmed'}
                        </Badge>
                      </div>
                    }
                  >
                    <div className="space-y-3 text-xs text-[var(--spotza-text-secondary)]">
                      {prop.parking_entrance_description && (
                        <p>Entrance: {prop.parking_entrance_description}</p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono tabular-nums">
                          {typeof prop.latitude === 'number' &&
                          typeof prop.longitude === 'number'
                            ? `${prop.latitude.toFixed(5)}, ${prop.longitude.toFixed(5)} (${prop.location_source})`
                            : 'Address only'}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                          onClick={() => openEditLiveProperty(prop)}
                        >
                          Edit Location
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {!isLiveBackend && (
            <div className="grid gap-4 md:grid-cols-2">
              {ownerListings.length === 0 ? (
                <div className="md:col-span-2">
                  <EmptyState
                    title="No owner spaces listed yet"
                    description="Add a demo residential or private bay to preview listing management and map pin selection."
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
                        <Badge variant="success">
                          {listing.listingStatusLabel}
                        </Badge>
                      </div>
                    }
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--spotza-text-secondary)]">
                        <span>
                          {listing.coverage === 'covered' ? 'Covered' : 'Uncovered'}{' '}
                          · Owner ID: {listing.ownerAccountId}
                        </span>
                        <span className="text-sm font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                          ${listing.hourlyRate.toFixed(2)}/hr · Cap $
                          {listing.dailyCap.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--spotza-border-subtle)] pt-2.5 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono text-[var(--spotza-text-secondary)]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
                          {typeof listing.latitude === 'number' &&
                          typeof listing.longitude === 'number'
                            ? `${listing.latitude.toFixed(5)}, ${listing.longitude.toFixed(5)}`
                            : 'Manual address'}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                          onClick={() => openEditDemoListing(listing)}
                        >
                          Edit Location
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Owner Earnings Preview (Sample Data)
              </h2>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate(OWNER_ROUTES.EARNINGS)}
              >
                Open Full Earnings Page
              </Button>
            </div>
          }
        >
          <div className="space-y-2 text-sm text-[var(--spotza-text-secondary)]">
            <p>
              Sample monthly demo benchmark across owner spaces:{' '}
              <strong className="text-[var(--spotza-deep-forest)]">
                ${estimatedMonthlyTotal.toFixed(2)}
              </strong>{' '}
              (placeholder preview)
            </p>
            <p className="text-xs">{ownerProfile?.payoutSchedulePlaceholder}</p>
          </div>
        </Card>
      )}

      <Modal
        isOpen={isAddSpaceModalOpen}
        onClose={() => setIsAddSpaceModalOpen(false)}
        title={
          editingProperty || editingDemoId
            ? 'Edit Parking Space Location'
            : isLiveBackend
              ? 'Add Parking Space & Entrance Pin'
              : 'Add Demo Owner Parking Space'
        }
        description={`Associated with account ${account?.accountId ?? ''}`}
        size="lg"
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
              isLoading={isSaving}
              disabled={!newTitle.trim() || !locationDraft?.locationConfirmed}
              onClick={() => void handleSaveListing()}
            >
              {editingProperty || editingDemoId
                ? 'Save Updated Location'
                : isLiveBackend
                  ? 'Save Parking Space'
                  : 'Save Demo Space'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {saveFeedback && saveFeedback.variant === 'error' && (
            <Alert variant="error" title="Location Verification Required">
              {saveFeedback.message}
            </Alert>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                label="Space Title *"
                placeholder="e.g. Nehru Place Private Driveway"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
            </div>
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

          {!editingProperty && (
            <Input
              label="Hourly Rate Preview ($)"
              type="number"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
            />
          )}

          <OwnerLocationEditor
            key={editingProperty?.id ?? editingDemoId ?? 'new-owner-space'}
            initialValue={
              editingProperty
                ? {
                    address: {
                      country: editingProperty.country,
                      state: editingProperty.state,
                      city: editingProperty.city,
                      locality: editingProperty.locality,
                      streetAddress: editingProperty.street_address,
                      landmark: editingProperty.landmark ?? '',
                      pincode: editingProperty.pincode,
                      entranceDescription:
                        editingProperty.parking_entrance_description ?? '',
                    },
                    coordinates:
                      typeof editingProperty.latitude === 'number' &&
                      typeof editingProperty.longitude === 'number'
                        ? {
                            latitude: editingProperty.latitude,
                            longitude: editingProperty.longitude,
                          }
                        : null,
                    accuracyMeters: editingProperty.location_accuracy_meters,
                    locationSource: editingProperty.location_source,
                    locationConfirmed: editingProperty.location_confirmed,
                  }
                : editingDemoId && locationDraft
                  ? locationDraft
                  : undefined
            }
            onChange={handleLocationChange}
          />
        </div>
      </Modal>

      <RoleSwitcherModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
      />
    </Container>
  );
}
