import { useEffect, useRef, useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
  Input,
  Select,
  type SelectOption,
} from '@/src/components';
import { DRIVER_ROUTES } from '@/src/constants/routes';
import { BookingSummary } from '../components/BookingSummary';
import { VehicleSelector } from '../components/VehicleSelector';
import { useDriverState } from '../context/DriverStateContext';
import type { BookingDurationMode } from '../types/driver.types';

const TIME_OPTIONS: readonly SelectOption[] = [
  { value: '08:00', label: '08:00 AM' },
  { value: '09:00', label: '09:00 AM' },
  { value: '10:00', label: '10:00 AM' },
  { value: '12:00', label: '12:00 PM' },
  { value: '14:00', label: '02:00 PM' },
  { value: '16:00', label: '04:00 PM' },
  { value: '18:00', label: '06:00 PM' },
];

const BASE_DURATION_OPTIONS: readonly SelectOption[] = [
  { value: 'hourly:1', label: '1 hour' },
  { value: 'hourly:2', label: '2 hours' },
  { value: 'hourly:3', label: '3 hours' },
  { value: 'hourly:4', label: '4 hours' },
  { value: 'hourly:6', label: '6 hours' },
  { value: 'hourly:8', label: '8 hours' },
  { value: 'daily:24', label: '24 hours (Daily cap preview)' },
  { value: 'weekly:168', label: '1 Week (Weekly pass preview)' },
  { value: 'custom:10', label: 'Custom duration (hours)' },
];

export function BookingPreview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    parkingSpaces,
    vehicles,
    defaultVehicle,
    searchCriteria,
  } = useDriverState();

  const space = parkingSpaces.find((item) => item.id === id);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    defaultVehicle?.id ?? vehicles[0]?.id ?? null
  );
  const [entryDate, setEntryDate] = useState(searchCriteria.date);
  const [entryTime, setEntryTime] = useState(searchCriteria.arrivalTime);
  const [durationMode, setDurationMode] =
    useState<BookingDurationMode>('hourly');
  const [durationHours, setDurationHours] = useState<number>(3);
  const tapGuardRef = useRef(false);
  const tapTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (tapTimeoutRef.current !== null) {
        window.clearTimeout(tapTimeoutRef.current);
      }
    };
  }, []);

  if (!space) {
    return (
      <Container maxWidth="md" className="py-10">
        <EmptyState
          title="Demo parking space not found"
          description="Select a demo parking space first to preview estimated booking pricing."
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

  const selectedVehicle =
    vehicles.find((vehicle) => vehicle.id === selectedVehicleId) ??
    defaultVehicle;

  const durationOptions: readonly SelectOption[] =
    typeof space.monthlyRate === 'number'
      ? [
          ...BASE_DURATION_OPTIONS.slice(0, -1),
          { value: 'monthly:720', label: '1 Month (Monthly demo pass)' },
          BASE_DURATION_OPTIONS[BASE_DURATION_OPTIONS.length - 1],
        ]
      : BASE_DURATION_OPTIONS;

  const durationValue =
    durationMode === 'custom'
      ? 'custom:10'
      : `${durationMode}:${durationHours}`;

  const handleDurationChange = (raw: string) => {
    const [mode, hoursStr] = raw.split(':') as [BookingDurationMode, string];
    setDurationMode(mode);
    setDurationHours(Number(hoursStr) || 1);
  };

  const handleContinuePreview = () => {
    if (tapGuardRef.current || space.availabilityStatus === 'full') {
      return;
    }
    tapGuardRef.current = true;
    navigate(`/driver/parking/${space.id}/payment`, {
      state: {
        entryDate,
        entryTime,
        durationHours,
        durationMode,
        vehicleId: selectedVehicle?.id ?? null,
        vehicleLabel: selectedVehicle?.label ?? 'Default Demo Vehicle',
        vehicleCategory: selectedVehicle?.category ?? 'car',
      },
    });
    if (tapTimeoutRef.current !== null) {
      window.clearTimeout(tapTimeoutRef.current);
    }
    tapTimeoutRef.current = window.setTimeout(() => {
      tapGuardRef.current = false;
      tapTimeoutRef.current = null;
    }, 350);
  };

  return (
    <Container maxWidth="lg" className="space-y-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)]">
              Booking Interface Preview
            </h1>
            <Badge variant="warning" showIcon={false}>
              Preview Only
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--spotza-text-secondary)]">
            Customize schedule and duration to preview estimated pricing.
          </p>
        </div>
      </div>

      <Alert variant="warning" title="Booking Engine Not Yet Connected">
        This is a frontend preview only. Continuing will not reserve a live
        parking spot, generate a real booking confirmation, or process any payment.
      </Alert>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          <Card
            header={
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Selected Parking Space (Demo)
              </h2>
            }
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  {space.name}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--spotza-text-secondary)]">
                  <MapPin
                    className="h-3.5 w-3.5 text-[var(--spotza-emerald)]"
                    aria-hidden="true"
                  />
                  <span>{space.address}</span>
                </p>
              </div>
              <Badge variant="info" showIcon={false}>
                {space.coverage === 'covered' ? 'Covered' : 'Uncovered'}
              </Badge>
            </div>
          </Card>

          <Card
            header={
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Schedule &amp; Vehicle Configuration
              </h2>
            }
          >
            <div className="space-y-6">
              <VehicleSelector
                label="Select Vehicle for Preview"
                vehicles={vehicles}
                selectedVehicleId={selectedVehicle?.id ?? null}
                onSelectVehicle={(vehicle) => setSelectedVehicleId(vehicle.id)}
                onManageVehicles={() => navigate(DRIVER_ROUTES.VEHICLES)}
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Entry Date"
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                />

                <Select
                  label="Entry Time"
                  options={TIME_OPTIONS}
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                />

                <Select
                  label="Duration"
                  options={durationOptions}
                  value={durationValue}
                  onChange={(e) => handleDurationChange(e.target.value)}
                />
              </div>

              {durationMode === 'custom' && (
                <div className="max-w-xs">
                  <Input
                    label="Custom Duration (Hours)"
                    type="number"
                    min={1}
                    max={720}
                    value={String(durationHours)}
                    onChange={(e) => {
                      const nextHours = Math.max(
                        1,
                        Math.min(720, Number(e.target.value) || 1)
                      );
                      setDurationHours(nextHours);
                    }}
                    helperText="Supports custom duration between 1 and 720 hours."
                  />
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-24">
          <BookingSummary
            space={space}
            selectedVehicle={selectedVehicle}
            entryDate={entryDate}
            entryTime={entryTime}
            durationHours={durationHours}
            durationMode={durationMode}
          />

          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={space.availabilityStatus === 'full'}
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={handleContinuePreview}
          >
            {space.availabilityStatus === 'full'
              ? 'Listing Currently Full'
              : 'Proceed to Payment Selection'}
          </Button>
        </div>
      </div>
    </Container>
  );
}
