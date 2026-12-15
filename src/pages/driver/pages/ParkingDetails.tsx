import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Clock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Container,
  Divider,
  EmptyState,
} from '@/src/components';
import { DRIVER_ROUTES } from '@/src/constants/routes';
import { useDriverState } from '../context/DriverStateContext';
import {
  FACILITY_LABELS,
  VEHICLE_CATEGORY_LABELS,
} from '../data/demoDriverData';
import { formatCurrency } from '../utils/parkingFilters';

export function ParkingDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    parkingSpaces,
    isParkingSaved,
    toggleSavedParking,
    recordViewedParking,
  } = useDriverState();

  const [imageError, setImageError] = useState(false);

  const space = parkingSpaces.find((item) => item.id === id);

  useEffect(() => {
    if (space) {
      recordViewedParking(space.id);
    }
  }, [space, recordViewedParking]);

  if (!space) {
    return (
      <Container maxWidth="md" className="py-10">
        <EmptyState
          title="Demo parking space not found"
          description="This demo listing ID is unavailable. Return to the search page to browse sample spaces."
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(DRIVER_ROUTES.SEARCH)}
            >
              Browse Demo Parking
            </Button>
          }
        />
      </Container>
    );
  }

  const saved = isParkingSaved(space.id);

  return (
    <Container maxWidth="lg" className="space-y-6 py-6 sm:py-8">
      <Alert variant="info" title="Demo Parking Information">
        This page presents placeholder details for a sample SPOTZA parking location.
        Live availability and booking confirmation are not active.
      </Alert>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          <Card padding="none">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--spotza-deep-forest)]/10">
              {!imageError ? (
                <img
                  src={space.imageUrl}
                  alt={`${space.name} demo photo`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[var(--spotza-deep-forest)] to-[var(--spotza-secondary-green)] p-8 text-center text-[var(--spotza-mint)]">
                  <MapPin className="mb-2 h-8 w-8 text-[var(--spotza-emerald)]" />
                  <p className="text-base font-bold">{space.name}</p>
                  <p className="mt-1 text-xs opacity-80">{space.parkingType}</p>
                </div>
              )}

              <div className="absolute top-4 left-4">
                <Badge variant="default" showIcon={false} className="bg-[var(--spotza-white)]/95">
                  Demo Listing
                </Badge>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)]">
                    {space.name}
                  </h1>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[var(--spotza-text-secondary)]">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-[var(--spotza-emerald)]"
                      aria-hidden="true"
                    />
                    <span>{space.address}</span>
                  </p>
                </div>

                <Badge variant={space.coverage === 'covered' ? 'success' : 'info'}>
                  {space.coverage === 'covered' ? 'Covered' : 'Uncovered'} ·{' '}
                  {space.parkingType}
                </Badge>
              </div>

              <p className="text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
                {space.description}
              </p>
            </div>
          </Card>

          <Card
            header={
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Vehicle Compatibility &amp; Facilities
              </h2>
            }
          >
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-xs font-bold text-[var(--spotza-text-secondary)]">
                  Compatible Vehicles
                </p>
                <div className="flex flex-wrap gap-2">
                  {space.compatibleVehicles.map((category) => (
                    <Badge key={category} variant="default" showIcon={false}>
                      {VEHICLE_CATEGORY_LABELS[category]}
                    </Badge>
                  ))}
                </div>
              </div>

              <Divider spacing="none" />

              <div>
                <p className="mb-2 text-xs font-bold text-[var(--spotza-text-secondary)]">
                  Available Facilities (Demo)
                </p>
                <div className="flex flex-wrap gap-2">
                  {space.facilities.map((facility) => (
                    <Badge key={facility} variant="success">
                      {FACILITY_LABELS[facility]}
                    </Badge>
                  ))}
                </div>
              </div>

              <Divider spacing="none" />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--spotza-emerald)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                      Security Information
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--spotza-text-secondary)]">
                      {space.securityInfo}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock
                    className="mt-0.5 h-5 w-5 shrink-0 text-[var(--spotza-emerald)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                      Operating Hours
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--spotza-text-secondary)]">
                      {space.operatingHours}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card
            header={
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Owner Information Placeholder
              </h2>
            }
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar name={space.ownerPlaceholderName} size="md" />
                <div>
                  <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                    {space.ownerPlaceholderName}
                  </p>
                  <p className="text-xs text-[var(--spotza-text-secondary)]">
                    {space.ownerPlaceholderRole}
                  </p>
                </div>
              </div>
              <Badge variant="default" showIcon={false}>
                Placeholder
              </Badge>
            </div>
          </Card>
        </div>

        {/* Sticky Desktop Action & Rate Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <Card
            header={
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
                    Demo Rate
                  </span>
                  <p className="text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                    {formatCurrency(space.hourlyRate)}
                    <span className="text-sm font-medium text-[var(--spotza-text-secondary)]">
                      {' '}
                      / hour
                    </span>
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-[var(--spotza-secondary-green)]">
                  Daily cap {formatCurrency(space.dailyCap)}
                </span>
              </div>
            }
          >
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl bg-[var(--spotza-warm-white)] p-3.5 text-xs text-[var(--spotza-text-secondary)]">
                <p className="font-semibold text-[var(--spotza-deep-forest)]">
                  Distance: {space.distanceKm.toFixed(1)} km (demo estimate)
                </p>
                <p>
                  Continuing opens the Booking Interface Preview to estimate your
                  parking duration and total.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={() => navigate(`/driver/parking/${space.id}/preview`)}
                >
                  Continue to Booking Preview
                </Button>

                <Button
                  variant={saved ? 'secondary' : 'outline'}
                  size="md"
                  fullWidth
                  leftIcon={
                    <Bookmark
                      className={
                        saved
                          ? 'h-4 w-4 fill-[var(--spotza-emerald)] text-[var(--spotza-emerald)]'
                          : 'h-4 w-4'
                      }
                    />
                  }
                  onClick={() => toggleSavedParking(space.id)}
                >
                  {saved ? 'Saved in Local List' : 'Save Parking'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </Container>
  );
}
