import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CalendarCheck2,
  DollarSign,
  Edit3,
  MapPin,
  Plus,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  SpotzaMapViewport,
  type ConfirmedOwnerLocationValue,
} from '@/src/components';
import { BUSINESS_ROUTES } from '@/src/constants/routes';
import {
  DEMO_BUSINESS_PROPERTIES,
  DEMO_HOST_BOOKINGS,
} from '@/src/data/hostDemoData';
import { NEHRU_PLACE_CENTER } from '@/src/data/ncrLocations';
import { DEMO_PRIMARY_ACCOUNT_ID } from '@/src/services/authService';
import {
  createParkingListing,
  createParkingProperty,
  getBusinessProfilesByOwner,
  getOwnerProperties,
  updateParkingProperty,
} from '@/src/services';
import type { BusinessProperty } from '@/src/types/account';
import type { ParkingPropertyRow } from '@/src/types/database';
import type { ParkingMapMarker } from '@/src/types/location';
import { cn } from '@/src/utils/cn';

type BusinessTab = 'properties' | 'bookings' | 'revenue';

interface DemoBusinessPropertyWithCoords extends BusinessProperty {
  latitude?: number | null;
  longitude?: number | null;
  locality?: string;
  city?: string;
  pincode?: string;
  landmark?: string;
  entranceDescription?: string;
}

export interface BusinessDashboardProps {
  initialTab?: BusinessTab;
  openAddModalOnMount?: boolean;
}

export function BusinessDashboard({
  initialTab = 'properties',
  openAddModalOnMount = false,
}: BusinessDashboardProps = {}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const baseRoute = pathname.startsWith(BUSINESS_ROUTES.ALIAS_DASHBOARD)
    ? BUSINESS_ROUTES.ALIAS_DASHBOARD
    : BUSINESS_ROUTES.DASHBOARD;
  const { account, authUser, isLiveBackend, businessProfile, customerProfile } =
    useAuth();
  const [activeTab, setActiveTab] = useState<BusinessTab>(initialTab);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isAddPropertyModalOpen, setIsAddPropertyModalOpen] = useState(
    openAddModalOnMount
  );
  const [editingProperty, setEditingProperty] =
    useState<ParkingPropertyRow | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (openAddModalOnMount) {
      setIsAddPropertyModalOpen(true);
    }
  }, [openAddModalOnMount]);
  const [editingDemoId, setEditingDemoId] = useState<string | null>(null);

  const [liveProperties, setLiveProperties] = useState<
    readonly ParkingPropertyRow[]
  >([]);
  const [liveLoadError, setLiveLoadError] = useState<string | null>(null);
  const [liveBusinessProfileId, setLiveBusinessProfileId] = useState<
    string | null
  >(null);
  const [isLoadingLive, setIsLoadingLive] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  const [properties, setProperties] = useState<DemoBusinessPropertyWithCoords[]>(
    () =>
      DEMO_BUSINESS_PROPERTIES.filter(
        (prop) => prop.partnerAccountId === account?.accountId
      )
  );
  const [newPropName, setNewPropName] = useState('');
  const [newBays, setNewBays] = useState('30');
  const [newRate, setNewRate] = useState('4.50');
  const [locationDraft, setLocationDraft] =
    useState<ConfirmedOwnerLocationValue | null>(null);

  const loadPartnerLiveProperties = useCallback(async () => {
    if (!isLiveBackend || !authUser) {
      setLiveProperties([]);
      setLiveLoadError(null);
      return;
    }
    setIsLoadingLive(true);
    setLiveLoadError(null);
    const [bpRes, propRes] = await Promise.all([
      getBusinessProfilesByOwner(authUser.id),
      getOwnerProperties(authUser.id),
    ]);
    setIsLoadingLive(false);

    if (bpRes.ok && bpRes.data.length > 0) {
      setLiveBusinessProfileId(bpRes.data[0].id);
    }
    if (propRes.ok) {
      setLiveProperties(propRes.data);
    } else {
      setLiveProperties([]);
      setLiveLoadError(propRes.error.message);
    }
  }, [authUser, isLiveBackend]);

  useEffect(() => {
    void loadPartnerLiveProperties();
  }, [loadPartnerLiveProperties]);

  const partnerProperties = useMemo(
    () =>
      properties.filter((prop) => prop.partnerAccountId === account?.accountId),
    [properties, account?.accountId]
  );

  const partnerBookings = useMemo(() => {
    const targetAccountId = isLiveBackend
      ? DEMO_PRIMARY_ACCOUNT_ID
      : account?.accountId;
    return DEMO_HOST_BOOKINGS.filter(
      (item) =>
        item.accountId === targetAccountId &&
        item.roleScope === 'business-partner'
    );
  }, [account?.accountId, isLiveBackend]);

  const totalBays = useMemo(
    () => partnerProperties.reduce((sum, prop) => sum + prop.totalBaysDemo, 0),
    [partnerProperties]
  );

  const monthlyRevenueEstimate = useMemo(() => {
    if (isLiveBackend) {
      return DEMO_BUSINESS_PROPERTIES.filter(
        (prop) => prop.partnerAccountId === DEMO_PRIMARY_ACCOUNT_ID
      ).reduce((sum, prop) => sum + prop.monthlyRevenueEstimate, 0);
    }
    return partnerProperties.reduce(
      (sum, prop) => sum + prop.monthlyRevenueEstimate,
      0
    );
  }, [isLiveBackend, partnerProperties]);

  const propertyMapMarkers = useMemo<readonly ParkingMapMarker[]>(() => {
    if (isLiveBackend) {
      return liveProperties
        .filter(
          (p) => typeof p.latitude === 'number' && typeof p.longitude === 'number'
        )
        .map((p) => ({
          id: p.id,
          propertyId: p.id,
          title: p.property_name,
          locality: p.locality,
          city: p.city,
          landmark: p.landmark,
          entranceDescription: p.parking_entrance_description,
          coordinates: { latitude: p.latitude!, longitude: p.longitude! },
          isConfirmedLocation: p.location_confirmed,
          isDemoData: false,
        }));
    }

    return partnerProperties
      .filter(
        (p) => typeof p.latitude === 'number' && typeof p.longitude === 'number'
      )
      .map((p) => ({
        id: p.id,
        title: p.propertyName,
        locality: p.locality ?? p.district,
        city: p.city ?? 'Delhi',
        landmark: p.landmark,
        entranceDescription: p.entranceDescription,
        coordinates: { latitude: p.latitude!, longitude: p.longitude! },
        hourlyRate: p.hourlyBaseRate,
        currency: 'USD',
        isConfirmedLocation: true,
        isDemoData: true,
      }));
  }, [isLiveBackend, liveProperties, partnerProperties]);

  const handleLocationChange = useCallback(
    (value: ConfirmedOwnerLocationValue) => {
      setLocationDraft(value);
    },
    []
  );

  const openCreateModal = () => {
    setEditingProperty(null);
    setEditingDemoId(null);
    setNewPropName('');
    setNewBays('30');
    setNewRate('4.50');
    setLocationDraft(null);
    setSaveFeedback(null);
    setIsAddPropertyModalOpen(true);
  };

  const openEditLiveProperty = (prop: ParkingPropertyRow) => {
    setEditingProperty(prop);
    setEditingDemoId(null);
    setNewPropName(prop.property_name);
    setLocationDraft({
      address: {
        country: prop.country,
        state: prop.state,
        city: prop.city,
        locality: prop.locality,
        streetAddress: prop.street_address,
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
    setIsAddPropertyModalOpen(true);
  };

  const handleSaveProperty = async () => {
    setSaveFeedback(null);
    if (!account || !newPropName.trim() || !locationDraft) return;
    if (!locationDraft.locationConfirmed) {
      setSaveFeedback({
        variant: 'error',
        message: 'Confirm the parking entrance location before saving.',
      });
      return;
    }

    const { address, coordinates, accuracyMeters, locationSource } =
      locationDraft;
    const bays = Math.max(1, Number(newBays) || 20);

    if (isLiveBackend && authUser) {
      setIsSaving(true);
      if (editingProperty) {
        const res = await updateParkingProperty(editingProperty.id, {
          property_name: newPropName.trim(),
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
          message: 'Commercial property location updated in Supabase.',
        });
      } else {
        const propRes = await createParkingProperty({
          owner_user_id: authUser.id,
          business_profile_id: liveBusinessProfileId,
          property_name: newPropName.trim(),
          property_type: 'commercial_garage',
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
          title: newPropName.trim(),
          parking_category: 'commercial_structure',
          covered: true,
          total_capacity: bays,
          status: 'active',
        });
        setIsSaving(false);
        if (!listingRes.ok) {
          setSaveFeedback({
            variant: 'error',
            message: `Property saved, but listing creation failed: ${listingRes.error.message}`,
          });
          await loadPartnerLiveProperties();
          return;
        }
        setSaveFeedback({
          variant: 'success',
          message:
            'Commercial property, confirmed entrance coordinates, and listing saved to Supabase.',
        });
      }

      await loadPartnerLiveProperties();
      setIsAddPropertyModalOpen(false);
      return;
    }

    // Demo Mode fallback
    const rate = Math.max(1, Number(newRate) || 4);
    const created: DemoBusinessPropertyWithCoords = {
      id: editingDemoId ?? `biz-prop-${Date.now()}`,
      partnerAccountId: account.accountId,
      propertyName: newPropName.trim(),
      district: `${address.locality.trim()}, ${address.city.trim()}`,
      totalBaysDemo: bays,
      hourlyBaseRate: rate,
      propertyStatusLabel: 'Demo Operational',
      monthlyRevenueEstimate: Math.round(bays * rate * 18),
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
      locality: address.locality.trim(),
      city: address.city.trim(),
      pincode: (address.pincode ?? '').trim(),
      landmark: address.landmark?.trim(),
      entranceDescription: address.entranceDescription?.trim(),
    };
    setProperties((prev) =>
      editingDemoId
        ? prev.map((item) => (item.id === editingDemoId ? created : item))
        : [created, ...prev]
    );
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
            Business Dashboard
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
            onClick={() => navigate(`${baseRoute}/earnings`)}
          >
            Earnings Ledger
          </Button>
          <Button
            variant="outline"
            size="sm"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={() => navigate(`${baseRoute}/profile`)}
          >
            Business Profile
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            {isLiveBackend ? 'Add Commercial Property' : 'Add Demo Property'}
          </Button>
        </div>
      </div>

      <Alert variant="info" title="Commercial Property Location Management">
        {isLiveBackend
          ? 'Commercial properties require confirmed parking entrance pins and save directly to Supabase under your partner account.'
          : `Commercial properties are scoped to ${account?.accountId} in Demo Mode.`}
      </Alert>

      {isLiveBackend && liveLoadError && (
        <Alert variant="warning" title="Supabase Commercial Query Unavailable">
          {liveLoadError} Database tables may not be migrated yet; sample
          operational previews remain available.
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
              Managed Properties
            </span>
            <Building2 className="h-4 w-4 text-[var(--spotza-emerald)]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {isLiveBackend ? liveProperties.length : partnerProperties.length}
          </p>
          <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
            {isLiveBackend ? 'Saved in Supabase' : `${totalBays} total demo bays`}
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
              label: isLiveBackend
                ? `Managed Properties (${liveProperties.length})`
                : `Managed Properties (${partnerProperties.length})`,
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
        <section aria-label="Managed commercial properties" className="space-y-6">
          {propertyMapMarkers.length > 0 && (
            <Card
              header={
                <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Partner Property Portfolio Map
                </h2>
              }
            >
              <SpotzaMapViewport
                mode="discovery"
                center={propertyMapMarkers[0]?.coordinates ?? NEHRU_PLACE_CENTER}
                markers={propertyMapMarkers}
                heightClassName="h-[260px]"
              />
            </Card>
          )}

          {isLiveBackend ? (
            <div className="grid gap-4 md:grid-cols-2">
              {isLoadingLive ? (
                <Card padding="md">
                  <p className="text-sm text-[var(--spotza-text-secondary)]">
                    Loading commercial properties from Supabase...
                  </p>
                </Card>
              ) : liveProperties.length === 0 ? (
                <div className="md:col-span-2">
                  <EmptyState
                    title="No commercial properties saved yet"
                    description="Add a property to confirm its parking entrance coordinates and save to Supabase."
                    action={
                      <Button variant="primary" size="sm" onClick={openCreateModal}>
                        Add Commercial Property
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
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono tabular-nums">
                          {typeof prop.latitude === 'number' &&
                          typeof prop.longitude === 'number'
                            ? `${prop.latitude.toFixed(5)}, ${prop.longitude.toFixed(5)}`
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
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {partnerProperties.length === 0 ? (
                <div className="md:col-span-2">
                  <EmptyState
                    title="No commercial properties yet"
                    description="Add a demo parking property to inspect commercial bay management and pin placement."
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
                            prop.propertyStatusLabel.includes('Operational')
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
            </div>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Commercial Earnings &amp; Operations Preview
              </h2>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate(`${baseRoute}/earnings`)}
              >
                Open Earnings Ledger
              </Button>
            </div>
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
        title={
          editingProperty
            ? 'Edit Commercial Property Location'
            : isLiveBackend
              ? 'Add Commercial Property & Entrance Pin'
              : 'Add Demo Commercial Property'
        }
        description={`Associated with partner account ${account?.accountId ?? ''}`}
        size="lg"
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
              isLoading={isSaving}
              disabled={
                !newPropName.trim() || !locationDraft?.locationConfirmed
              }
              onClick={() => void handleSaveProperty()}
            >
              {editingProperty
                ? 'Save Updated Location'
                : isLiveBackend
                  ? 'Save Commercial Property'
                  : 'Save Demo Property'}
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

          <Input
            label="Property Name *"
            placeholder="e.g. Nehru Place Multi-Level Garage"
            value={newPropName}
            onChange={(e) => setNewPropName(e.target.value)}
          />

          {!editingProperty && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Total Bays"
                type="number"
                value={newBays}
                onChange={(e) => setNewBays(e.target.value)}
              />
              <Input
                label="Base Hourly Rate Preview ($)"
                type="number"
                value={newRate}
                onChange={(e) => setNewRate(e.target.value)}
              />
            </div>
          )}

          <OwnerLocationEditor
            key={editingProperty?.id ?? editingDemoId ?? 'new-business-property'}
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
                : undefined
            }
            onChange={handleLocationChange}
            title="Commercial Property Address & Entrance Pin"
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
