import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
  SearchX,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
  ExternalDirectionsControl,
  Modal,
  SpotzaMapViewport,
} from '@/src/components';
import { NEHRU_PLACE_CENTER } from '@/src/data/ncrLocations';
import {
  calculateHaversineDistanceMeters,
  formatDistance,
  isValidCoordinates,
} from '@/src/services/locationService';
import type { ParkingMapMarker } from '@/src/types/location';
import { cn } from '@/src/utils/cn';
import { DriverLocationControl } from '../components/DriverLocationControl';
import { ParkingCard } from '../components/ParkingCard';
import { ParkingFilters } from '../components/ParkingFilters';
import { ParkingSearchBar } from '../components/ParkingSearchBar';
import { useDriverState } from '../context/DriverStateContext';
import { VEHICLE_CATEGORY_LABELS } from '../data/demoDriverData';
import type { DemoAvailabilityStatus } from '../types/driver.types';
import {
  filterAndSortParkingSpaces,
  formatCurrency,
} from '../utils/parkingFilters';

type ResultsViewMode = 'list' | 'map';

function getAvailabilityBadgeVariant(status: DemoAvailabilityStatus) {
  switch (status) {
    case 'available':
      return 'success' as const;
    case 'limited':
      return 'warning' as const;
    case 'full':
    default:
      return 'error' as const;
  }
}

export function ParkingResults() {
  const navigate = useNavigate();
  const { isLiveBackend } = useAuth();
  const locationInputRef = useRef<HTMLInputElement | null>(null);
  const {
    parkingSpaces,
    liveConfirmedListings,
    liveListingsError,
    driverLocation,
    selectedOrigin,
    selectedOriginLabel,
    selectMapOrigin,
    selectNcrPreset,
    activateNearbySearch,
    searchCriteria,
    updateSearchCriteria,
    filterCriteria,
    updateFilterCriteria,
    resetFilterCriteria,
    isParkingSaved,
    toggleSavedParking,
  } = useDriverState();

  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ResultsViewMode>('list');
  const [selectedMapSpotId, setSelectedMapSpotId] = useState<string | null>(
    null
  );

  const filteredLiveListings = useMemo(() => {
    const query = searchCriteria.location.trim().toLowerCase();
    return liveConfirmedListings
      .map((item) => {
        const coords =
          typeof item.latitude === 'number' && typeof item.longitude === 'number'
            ? { latitude: item.latitude, longitude: item.longitude }
            : null;
        const meters =
          selectedOrigin && coords
            ? calculateHaversineDistanceMeters(selectedOrigin, coords)
            : null;
        return {
          ...item,
          coords,
          distanceMeters: meters,
          distanceLabel: formatDistance(meters),
        };
      })
      .filter((item) => {
        if (query) {
          const matches =
            item.title.toLowerCase().includes(query) ||
            item.locality.toLowerCase().includes(query) ||
            item.city.toLowerCase().includes(query) ||
            (item.landmark?.toLowerCase().includes(query) ?? false);
          if (!matches) return false;
        }
        if (filterCriteria.coverage === 'covered' && !item.covered) return false;
        if (filterCriteria.coverage === 'uncovered' && item.covered) return false;
        if (
          filterCriteria.evChargingOnly &&
          !item.has_ev_charging &&
          item.ev_charger_count === 0
        ) {
          return false;
        }
        const facs = item.facilities ?? [];
        if (
          filterCriteria.securityOnly &&
          !facs.includes('cctv') &&
          !facs.includes('security_guard') &&
          !facs.includes('controlled_entry')
        ) {
          return false;
        }
        if (
          filterCriteria.twentyFourHourOnly &&
          !facs.includes('twenty_four_hour_access')
        ) {
          return false;
        }
        if (
          filterCriteria.maxHourlyRate !== null &&
          item.hourly_base_rate !== null &&
          Number(item.hourly_base_rate) > filterCriteria.maxHourlyRate
        ) {
          return false;
        }
        if (
          filterCriteria.radiusKm !== null &&
          item.distanceMeters !== null &&
          item.distanceMeters / 1000 > filterCriteria.radiusKm
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (filterCriteria.sortBy !== 'distance-asc') return 0;
        if (a.distanceMeters === null && b.distanceMeters === null) return 0;
        if (a.distanceMeters === null) return 1;
        if (b.distanceMeters === null) return -1;
        return a.distanceMeters - b.distanceMeters;
      });
  }, [
    filterCriteria.coverage,
    filterCriteria.evChargingOnly,
    filterCriteria.maxHourlyRate,
    filterCriteria.radiusKm,
    filterCriteria.securityOnly,
    filterCriteria.sortBy,
    filterCriteria.twentyFourHourOnly,
    liveConfirmedListings,
    searchCriteria.location,
    selectedOrigin,
  ]);

  const filteredSpaces = useMemo(
    () =>
      filterAndSortParkingSpaces(
        parkingSpaces,
        searchCriteria.location,
        filterCriteria,
        selectedOrigin
      ),
    [parkingSpaces, searchCriteria.location, filterCriteria, selectedOrigin]
  );

  const mapMarkers = useMemo<readonly ParkingMapMarker[]>(() => {
    const liveMarkers: ParkingMapMarker[] = filteredLiveListings
      .filter((item) => item.coords && isValidCoordinates(item.coords))
      .map((item) => ({
        id: `live-${item.listing_id}`,
        listingId: item.listing_id,
        propertyId: item.property_id,
        title: item.title,
        locality: item.locality,
        city: item.city,
        landmark: item.landmark,
        entranceDescription: item.parking_entrance_description,
        coordinates: item.coords!,
        covered: item.covered,
        distanceMeters: item.distanceMeters,
        isConfirmedLocation: item.location_confirmed,
        isDemoData: false,
        categoryLabel: item.parking_category,
      }));

    const demoMarkers: ParkingMapMarker[] = filteredSpaces.map((space) => ({
      id: space.id,
      title: space.name,
      locality: space.locality,
      city: space.city,
      landmark: space.landmark,
      entranceDescription: space.entranceDescription,
      coordinates: space.coordinates,
      hourlyRate: space.hourlyRate,
      currency: 'USD',
      covered: space.coverage === 'covered',
      availabilityStatus: space.availabilityStatus,
      availabilityLabel: space.availabilityLabel,
      distanceMeters: space.computedDistanceMeters,
      isConfirmedLocation: true,
      isDemoData: true,
      categoryLabel: space.parkingType,
    }));

    return [...liveMarkers, ...demoMarkers];
  }, [filteredLiveListings, filteredSpaces]);

  const activeMapMarker = useMemo(
    () =>
      mapMarkers.find((marker) => marker.id === selectedMapSpotId) ??
      mapMarkers[0] ??
      null,
    [mapMarkers, selectedMapSpotId]
  );

  const activeDemoSpot = useMemo(
    () =>
      activeMapMarker && activeMapMarker.isDemoData
        ? filteredSpaces.find((space) => space.id === activeMapMarker.id) ?? null
        : null,
    [activeMapMarker, filteredSpaces]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterCriteria.vehicleCategory !== 'all') count += 1;
    if (filterCriteria.maxHourlyRate !== null) count += 1;
    if (filterCriteria.radiusKm !== null) count += 1;
    if (filterCriteria.coverage !== 'all') count += 1;
    if (filterCriteria.evChargingOnly) count += 1;
    if (filterCriteria.securityOnly) count += 1;
    if (filterCriteria.twentyFourHourOnly) count += 1;
    return count;
  }, [filterCriteria]);

  const handleResetAll = () => {
    updateSearchCriteria({ location: '', searchMode: 'manual' });
    resetFilterCriteria();
  };

  const activeLocationSummary =
    searchCriteria.location.trim()
      ? `Area filter: "${searchCriteria.location.trim()}"`
      : selectedOriginLabel
        ? `Origin: ${selectedOriginLabel}`
        : searchCriteria.searchMode === 'nearby'
          ? 'Nearby sorting active'
          : 'Nehru Place & Delhi NCR';

  return (
    <Container maxWidth="xl" className="space-y-6 py-6 sm:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)]">
              Parking Search Results
            </h1>
            <Badge variant="info" showIcon={false}>
              {isLiveBackend && liveConfirmedListings.length > 0
                ? `${liveConfirmedListings.length} Live + Demo Samples`
                : 'Demo Pilot Data'}
            </Badge>
            {searchCriteria.searchMode === 'nearby' && (
              <Badge variant="success" showIcon={false}>
                Nearby Mode
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
            {activeLocationSummary} · {searchCriteria.date} at{' '}
            {searchCriteria.arrivalTime} ·{' '}
            {searchCriteria.vehicleCategory === 'all'
              ? 'All vehicles'
              : VEHICLE_CATEGORY_LABELS[searchCriteria.vehicleCategory]}
            {filterCriteria.radiusKm !== null
              ? ` · Within ${filterCriteria.radiusKm} km (straight-line)`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Toggle parking results view"
            className="inline-flex rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={cn(
                'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
                viewMode === 'list'
                  ? 'bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]'
                  : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-pressed={viewMode === 'map'}
              className={cn(
                'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
                viewMode === 'map'
                  ? 'bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]'
                  : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
              )}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Map View
            </button>
          </div>

          <Button
            variant={filterCriteria.sortBy === 'distance-asc' ? 'secondary' : 'outline'}
            size="sm"
            leftIcon={<Navigation className="h-4 w-4 text-[var(--spotza-emerald)]" />}
            onClick={() => activateNearbySearch(selectedOriginLabel, selectedOrigin)}
          >
            Sort Nearest
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            onClick={() => setIsMobileFiltersOpen(true)}
            className="lg:hidden"
          >
            Filters &amp; Sort{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Button>
        </div>
      </div>

      <Alert variant="info" title="Straight-Line Distance & Data Transparency">
        {selectedOrigin
          ? `Computing straight-line Haversine distances from ${selectedOriginLabel || 'selected coordinates'}. Straight-line distance is geographic proximity, not driving route distance.`
          : 'Select a Delhi NCR area, capture one-time GPS, or pick a point on the map to compute straight-line Haversine distances.'}{' '}
        Demo listings remain clearly labeled and separated from confirmed Supabase
        database listings.
      </Alert>

      <DriverLocationControl
        driverLocation={driverLocation}
        selectedOrigin={selectedOrigin}
        selectedOriginLabel={selectedOriginLabel}
        onSelectMapPoint={selectMapOrigin}
        onConfirmForNearby={(label, coords) => activateNearbySearch(label, coords)}
        onManualOverrideFocus={() => locationInputRef.current?.focus()}
        compact
      />

      <Card padding="md">
        <ParkingSearchBar
          criteria={searchCriteria}
          onChange={updateSearchCriteria}
          onSelectLocalityPreset={selectNcrPreset}
          onSelectGeocodeResult={(res) => {
            selectMapOrigin(res.coordinates, res.formattedAddress);
          }}
          onSubmit={() => {
            /* Results filter reactively on searchCriteria changes */
          }}
          submitLabel="Update"
          locationInputRef={locationInputRef}
          compact
        />
      </Card>

      {isLiveBackend && liveListingsError && (
        <Alert variant="warning" title="Live Supabase Listings Unavailable">
          {liveListingsError} Showing verified demo pilot listings below until
          database migrations are applied.
        </Alert>
      )}

      {/* Confirmed Database Listings from Supabase `public_parking_discovery` */}
      {isLiveBackend && filteredLiveListings.length > 0 && (
        <section aria-label="Confirmed parking listings" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[var(--spotza-deep-forest)]">
              <ShieldCheck className="h-5 w-5 text-[var(--spotza-emerald)]" />
              Confirmed SPOTZA Listings ({filteredLiveListings.length})
            </h2>
            <Badge variant="success">Live Supabase Data</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {filteredLiveListings.map((item) => (
              <Card
                key={item.listing_id}
                padding="md"
                className="border-[var(--spotza-emerald)]/35"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="success" showIcon={false}>
                        {item.location_confirmed ? 'Location Confirmed' : 'Pending Pin'}
                      </Badge>
                      <Badge variant="info" showIcon={false}>
                        {item.covered ? 'Covered' : 'Uncovered'} · {item.total_capacity} bays
                      </Badge>
                      {item.available_ev_charger_count > 0 ? (
                        <Badge variant="success" showIcon={false}>
                          EV Chargers: {item.available_ev_charger_count}/{item.ev_charger_count} Available
                        </Badge>
                      ) : item.has_ev_charging || item.ev_charger_count > 0 ? (
                        <Badge variant="warning" showIcon={false}>
                          {item.ev_charger_count > 0
                            ? `EV Chargers (${item.ev_charger_count}) Busy / Unsynced`
                            : 'EV Facility Listed'}
                        </Badge>
                      ) : null}
                    </div>
                    <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                      {item.title}
                    </h3>
                    <p className="flex items-center gap-1.5 text-xs text-[var(--spotza-text-secondary)]">
                      <MapPin className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
                      <span>
                        {item.locality}, {item.city}
                        {item.landmark ? ` · Near ${item.landmark}` : ''}
                      </span>
                    </p>
                    {item.parking_entrance_description && (
                      <p className="text-xs text-[var(--spotza-text-secondary)]">
                        Entrance: {item.parking_entrance_description}
                      </p>
                    )}
                  </div>
                  {item.distanceMeters !== null && (
                    <Badge variant="default" showIcon={false}>
                      {item.distanceLabel} straight-line
                    </Badge>
                  )}
                </div>

                <div className="mt-4 flex flex-col gap-3 border-t border-[var(--spotza-border-subtle)] pt-3">
                  <ExternalDirectionsControl
                    compact
                    destination={item.coords}
                    origin={selectedOrigin}
                    destinationLabel={item.title}
                  />
                  <div>
                    <Button
                      variant="outline"
                      size="sm"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      onClick={() => navigate(`/driver/parking/${item.listing_id}`)}
                    >
                      View Listing Details
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <aside className="hidden lg:col-span-4 lg:block">
          <Card padding="md">
            <ParkingFilters
              filters={filterCriteria}
              onChange={updateFilterCriteria}
              onReset={handleResetAll}
              resultCount={filteredSpaces.length}
            />
          </Card>
        </aside>

        <section
          aria-label="Parking search results"
          className="lg:col-span-8"
        >
          {filteredSpaces.length === 0 && filteredLiveListings.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-5 w-5" />}
              title="No matching parking spots"
              description="Adjust your area query, search radius, vehicle compatibility, or facility filters."
              action={
                <Button variant="primary" size="sm" onClick={handleResetAll}>
                  Reset Search &amp; Filters
                </Button>
              }
            />
          ) : viewMode === 'map' ? (
            <div className="space-y-5">
              <SpotzaMapViewport
                mode="discovery"
                center={selectedOrigin ?? activeMapMarker?.coordinates ?? NEHRU_PLACE_CENTER}
                driverCoordinates={selectedOrigin}
                markers={mapMarkers}
                selectedMarkerId={activeMapMarker?.id ?? null}
                onSelectMarker={(marker) => setSelectedMapSpotId(marker.id)}
                onReturnToCurrentLocation={() => {
                  if (driverLocation.coordinates) {
                    selectMapOrigin(
                      driverLocation.coordinates,
                      driverLocation.confirmedLabel
                    );
                  }
                }}
              />

              {activeMapMarker && (
                <Card
                  padding="md"
                  className="border-[var(--spotza-emerald)]/35"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {activeMapMarker.isDemoData && activeDemoSpot ? (
                          <Badge
                            variant={getAvailabilityBadgeVariant(
                              activeDemoSpot.availabilityStatus
                            )}
                          >
                            {activeDemoSpot.availabilityLabel}
                          </Badge>
                        ) : (
                          <Badge variant="success">Confirmed Database Listing</Badge>
                        )}
                        <span className="text-xs font-medium text-[var(--spotza-text-secondary)]">
                          {activeMapMarker.locality}, {activeMapMarker.city}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[var(--spotza-deep-forest)]">
                        {activeMapMarker.title}
                      </h3>
                      <p className="text-xs text-[var(--spotza-text-secondary)]">
                        {activeMapMarker.landmark
                          ? `Near ${activeMapMarker.landmark} · `
                          : ''}
                        {activeMapMarker.distanceMeters !== null &&
                        activeMapMarker.distanceMeters !== undefined
                          ? `${formatDistance(activeMapMarker.distanceMeters)} straight-line`
                          : 'Coordinates pinned'}
                      </p>
                      {activeMapMarker.entranceDescription && (
                        <p className="text-xs text-[var(--spotza-secondary-green)]">
                          Entrance: {activeMapMarker.entranceDescription}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {activeDemoSpot && (
                        <>
                          <div className="text-left sm:text-right">
                            <p className="text-lg font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                              {formatCurrency(activeDemoSpot.hourlyRate)}/hr
                            </p>
                            <p className="text-[11px] font-medium text-[var(--spotza-text-secondary)]">
                              Daily cap {formatCurrency(activeDemoSpot.dailyCap)}
                            </p>
                          </div>
                          <Button
                            variant="primary"
                            size="sm"
                            rightIcon={<ArrowRight className="h-4 w-4" />}
                            onClick={() =>
                              navigate(`/driver/parking/${activeDemoSpot.id}`)
                            }
                          >
                            Quick Book &amp; Details
                          </Button>
                        </>
                      )}

                      {!activeMapMarker.isDemoData && activeMapMarker.listingId && (
                        <Button
                          variant="primary"
                          size="sm"
                          rightIcon={<ArrowRight className="h-4 w-4" />}
                          onClick={() =>
                            navigate(`/driver/parking/${activeMapMarker.listingId}`)
                          }
                        >
                          View Details
                        </Button>
                      )}
                    </div>
                  </div>

                  {isValidCoordinates(activeMapMarker.coordinates) && (
                    <div className="mt-4 border-t border-[var(--spotza-border-subtle)] pt-3">
                      <ExternalDirectionsControl
                        compact
                        destination={activeMapMarker.coordinates}
                        origin={selectedOrigin}
                        destinationLabel={activeMapMarker.title}
                      />
                    </div>
                  )}
                </Card>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {filteredSpaces.map((space) => (
                <ParkingCard
                  key={space.id}
                  space={space}
                  distanceLabel={space.distanceLabel}
                  isSaved={isParkingSaved(space.id)}
                  onToggleSave={toggleSavedParking}
                  onSelect={(id) => navigate(`/driver/parking/${id}`)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <Modal
        isOpen={isMobileFiltersOpen}
        onClose={() => setIsMobileFiltersOpen(false)}
        title="Filter &amp; Sort Results"
        description="Filter by straight-line radius, vehicle compatibility, and facilities."
        footer={
          <Button
            variant="primary"
            fullWidth
            onClick={() => setIsMobileFiltersOpen(false)}
          >
            Show {filteredSpaces.length}{' '}
            {filteredSpaces.length === 1 ? 'Result' : 'Results'}
          </Button>
        }
      >
        <ParkingFilters
          filters={filterCriteria}
          onChange={updateFilterCriteria}
          onReset={handleResetAll}
          resultCount={filteredSpaces.length}
        />
      </Modal>
    </Container>
  );
}
