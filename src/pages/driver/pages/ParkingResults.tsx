import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
  Modal,
} from '@/src/components';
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
  const locationInputRef = useRef<HTMLInputElement | null>(null);
  const {
    parkingSpaces,
    driverLocation,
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

  const filteredSpaces = useMemo(
    () =>
      filterAndSortParkingSpaces(
        parkingSpaces,
        searchCriteria.location,
        filterCriteria
      ),
    [parkingSpaces, searchCriteria.location, filterCriteria]
  );

  const activeMapSpot = useMemo(
    () =>
      filteredSpaces.find((space) => space.id === selectedMapSpotId) ??
      filteredSpaces[0] ??
      null,
    [filteredSpaces, selectedMapSpotId]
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
      ? `Manual area: "${searchCriteria.location.trim()}"`
      : driverLocation.isLocationConfirmed && driverLocation.confirmedLabel
        ? `Nearby: ${driverLocation.confirmedLabel}`
        : searchCriteria.searchMode === 'nearby'
          ? 'Nearby demo sorting active'
          : 'All demo locations';

  return (
    <Container maxWidth="xl" className="space-y-6 py-6 sm:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)]">
              Parking Search Results
            </h1>
            <Badge variant="info" showIcon={false}>
              Demo Data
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
              ? ` · Within ${filterCriteria.radiusKm} km (demo)`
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
              Map Preview
            </button>
          </div>

          <Button
            variant={filterCriteria.sortBy === 'distance-asc' ? 'secondary' : 'outline'}
            size="sm"
            leftIcon={<Navigation className="h-4 w-4 text-[var(--spotza-emerald)]" />}
            onClick={() => activateNearbySearch(driverLocation.confirmedLabel)}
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

      <Alert variant="info" title="Demo Listings Only">
        {driverLocation.capturedLocation
          ? 'Real device GPS coordinates were captured locally, while parking spaces, availability badges, and distances below remain clearly labeled demo data until backend geospatial search is connected.'
          : 'Filtering and sorting run client-side over sample parking data. Demo availability labels do not represent live real-world occupancy.'}
      </Alert>

      <DriverLocationControl
        driverLocation={driverLocation}
        onConfirmForNearby={(label) => activateNearbySearch(label)}
        onManualOverrideFocus={() => locationInputRef.current?.focus()}
        compact
      />

      <Card padding="md">
        <ParkingSearchBar
          criteria={searchCriteria}
          onChange={updateSearchCriteria}
          onSubmit={() => {
            /* Results filter reactively on searchCriteria changes */
          }}
          submitLabel="Update"
          locationInputRef={locationInputRef}
          compact
        />
      </Card>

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
          aria-label="Demo parking results"
          className="lg:col-span-8"
        >
          {filteredSpaces.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-5 w-5" />}
              title="No matching demo parking spots"
              description="Adjust your location search, vehicle compatibility, or facility filters to see sample parking locations."
              action={
                <Button variant="primary" size="sm" onClick={handleResetAll}>
                  Reset Search &amp; Filters
                </Button>
              }
            />
          ) : viewMode === 'map' ? (
            <div className="space-y-5">
              <Card
                padding="lg"
                className="border-[var(--spotza-emerald)]/30 bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]"
                header={
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapIcon
                        className="h-5 w-5 text-[var(--spotza-emerald)]"
                        aria-hidden="true"
                      />
                      <h2 className="text-base font-bold text-[var(--spotza-white)]">
                        Map View Interface Placeholder
                      </h2>
                    </div>
                    <Badge variant="info" showIcon={false}>
                      Map SDK Deferred
                    </Badge>
                  </div>
                }
              >
                <div className="space-y-5">
                  <p className="text-xs leading-relaxed text-[var(--spotza-mint)]/85 sm:text-sm">
                    Interactive map rendering is prepared here for future map
                    provider integration. Select any demo zone pin below to
                    inspect its rate, demo availability, and proceed directly to
                    quick booking.
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredSpaces.map((space) => {
                      const isSelected = activeMapSpot?.id === space.id;
                      return (
                        <button
                          key={space.id}
                          type="button"
                          onClick={() => setSelectedMapSpotId(space.id)}
                          className={cn(
                            'flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
                            isSelected
                              ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-secondary-green)] text-[var(--spotza-white)]'
                              : 'border-white/15 bg-white/5 text-[var(--spotza-mint)] hover:bg-white/10'
                          )}
                        >
                          <div className="min-w-0 space-y-1">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--spotza-emerald)]">
                              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {space.mapZoneLabel}
                            </span>
                            <p className="truncate text-sm font-bold text-[var(--spotza-white)]">
                              {space.name}
                            </p>
                            <p className="text-xs opacity-80 tabular-nums">
                              {space.distanceKm.toFixed(1)} km (demo) ·{' '}
                              {space.availabilityLabel}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-extrabold tabular-nums text-[var(--spotza-white)]">
                            {formatCurrency(space.hourlyRate)}/hr
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>

              {activeMapSpot && (
                <Card
                  padding="md"
                  className="border-[var(--spotza-emerald)]/35"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={getAvailabilityBadgeVariant(
                            activeMapSpot.availabilityStatus
                          )}
                        >
                          {activeMapSpot.availabilityLabel}
                        </Badge>
                        <span className="text-xs font-medium text-[var(--spotza-text-secondary)]">
                          {activeMapSpot.mapZoneLabel}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[var(--spotza-deep-forest)]">
                        {activeMapSpot.name}
                      </h3>
                      <p className="text-xs text-[var(--spotza-text-secondary)]">
                        {activeMapSpot.address} ·{' '}
                        {activeMapSpot.distanceKm.toFixed(1)} km (demo)
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-left sm:text-right">
                        <p className="text-lg font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                          {formatCurrency(activeMapSpot.hourlyRate)}/hr
                        </p>
                        <p className="text-[11px] font-medium text-[var(--spotza-text-secondary)]">
                          Daily cap {formatCurrency(activeMapSpot.dailyCap)}
                        </p>
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                        onClick={() =>
                          navigate(`/driver/parking/${activeMapSpot.id}`)
                        }
                      >
                        Quick Book &amp; Details
                      </Button>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {filteredSpaces.map((space) => (
                <ParkingCard
                  key={space.id}
                  space={space}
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
        title="Filter &amp; Sort Demo Results"
        description="Client-side filters over SPOTZA demo listings."
        footer={
          <Button
            variant="primary"
            fullWidth
            onClick={() => setIsMobileFiltersOpen(false)}
          >
            Show {filteredSpaces.length} Demo{' '}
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
