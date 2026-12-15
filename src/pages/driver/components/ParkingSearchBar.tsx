import type { FormEvent, RefObject } from 'react';
import { MapPin, Search } from 'lucide-react';
import { Button, Input, Select, type SelectOption } from '@/src/components';
import { VEHICLE_CATEGORY_LABELS } from '../data/demoDriverData';
import type {
  DriverSearchCriteria,
  VehicleCategory,
} from '../types/driver.types';

const ARRIVAL_TIME_OPTIONS: readonly SelectOption[] = [
  { value: '07:00', label: '07:00 AM' },
  { value: '08:00', label: '08:00 AM' },
  { value: '09:00', label: '09:00 AM' },
  { value: '10:00', label: '10:00 AM' },
  { value: '12:00', label: '12:00 PM' },
  { value: '14:00', label: '02:00 PM' },
  { value: '16:00', label: '04:00 PM' },
  { value: '18:00', label: '06:00 PM' },
  { value: '20:00', label: '08:00 PM' },
];

const VEHICLE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: 'All vehicle types' },
  { value: 'two-wheeler', label: VEHICLE_CATEGORY_LABELS['two-wheeler'] },
  { value: 'car', label: VEHICLE_CATEGORY_LABELS.car },
  { value: 'suv', label: VEHICLE_CATEGORY_LABELS.suv },
  { value: 'commercial', label: VEHICLE_CATEGORY_LABELS.commercial },
];

export interface ParkingSearchBarProps {
  criteria: DriverSearchCriteria;
  onChange: (patch: Partial<DriverSearchCriteria>) => void;
  onSubmit: () => void;
  submitLabel?: string;
  compact?: boolean;
  locationInputRef?: RefObject<HTMLInputElement | null>;
}

export function ParkingSearchBar({
  criteria,
  onChange,
  onSubmit,
  submitLabel = 'Search Demo Spots',
  compact = false,
  locationInputRef,
}: ParkingSearchBarProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div
        className={
          compact
            ? 'grid gap-3 md:grid-cols-2 lg:grid-cols-12 lg:items-end'
            : 'grid gap-4 sm:grid-cols-2'
        }
      >
        <div className={compact ? 'lg:col-span-4' : 'sm:col-span-2'}>
          <Input
            ref={locationInputRef}
            label={
              criteria.searchMode === 'nearby'
                ? 'Manual Location Override'
                : 'Location or Area (Manual Entry)'
            }
            placeholder="Search Midtown, Central Station, Harbor..."
            value={criteria.location}
            onChange={(e) =>
              onChange({
                location: e.target.value,
                searchMode: e.target.value.trim() ? 'manual' : criteria.searchMode,
              })
            }
            leftIcon={<MapPin className="h-4 w-4" />}
          />
        </div>

        <div className={compact ? 'lg:col-span-2' : ''}>
          <Input
            label="Entry Date"
            type="date"
            value={criteria.date}
            onChange={(e) => onChange({ date: e.target.value })}
          />
        </div>

        <div className={compact ? 'lg:col-span-2' : ''}>
          <Select
            label="Arrival Time"
            options={ARRIVAL_TIME_OPTIONS}
            value={criteria.arrivalTime}
            onChange={(e) => onChange({ arrivalTime: e.target.value })}
          />
        </div>

        <div className={compact ? 'lg:col-span-2' : 'sm:col-span-2'}>
          <Select
            label="Vehicle Type"
            options={VEHICLE_OPTIONS}
            value={criteria.vehicleCategory}
            onChange={(e) =>
              onChange({
                vehicleCategory: e.target.value as VehicleCategory | 'all',
              })
            }
          />
        </div>

        <div className={compact ? 'lg:col-span-2' : 'sm:col-span-2'}>
          <Button
            type="submit"
            variant="primary"
            fullWidth
            leftIcon={<Search className="h-4 w-4" />}
          >
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
