import { useMemo, useRef, useState } from 'react';
import { Navigation, SearchX, SlidersHorizontal } from 'lucide-react';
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
import { DriverLocationControl } from '../components/DriverLocationControl';
import { ParkingCard } from '../components/ParkingCard';
import { ParkingFilters } from '../components/ParkingFilters';
import { ParkingSearchBar } from '../components/ParkingSearchBar';
import { useDriverState } from '../context/DriverStateContext';
import { VEHICLE_CATEGORY_LABELS } from '../data/demoDriverData';
import { filterAndSortParkingSpaces } from '../utils/parkingFilters';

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

  const filteredSpaces = useMemo(
    () =>
      filterAndSortParkingSpaces(
        parkingSpaces,
        searchCriteria.location,
        filterCriteria
      ),
    [parkingSpaces, searchCriteria.location, filterCriteria]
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
          ? 'Real device GPS coordinates were captured locally, while parking spaces and distances below remain clearly labeled demo data until backend geospatial search is connected.'
          : 'Filtering and sorting run client-side over sample parking data. Demo listings do not represent live real-world availability.'}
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
          aria-label="Demo parking results list"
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
