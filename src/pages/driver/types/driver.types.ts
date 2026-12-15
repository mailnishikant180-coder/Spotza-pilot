export type VehicleCategory =
  | 'two-wheeler'
  | 'car'
  | 'suv'
  | 'commercial';

export type ParkingCoverageType = 'covered' | 'uncovered';

export type ParkingFacility =
  | 'ev-charging'
  | 'cctv-security'
  | '24-hour-access'
  | 'gated-entry'
  | 'well-lit'
  | 'accessible-bay';

export type ParkingSortOption =
  | 'recommended'
  | 'price-asc'
  | 'price-desc'
  | 'distance-asc';

export interface DemoVehicle {
  id: string;
  label: string;
  category: VehicleCategory;
  platePlaceholder: string;
  color: string;
  isDefault: boolean;
}

export interface DemoParkingSpace {
  id: string;
  name: string;
  area: string;
  address: string;
  hourlyRate: number;
  dailyCap: number;
  distanceKm: number;
  parkingType: string;
  coverage: ParkingCoverageType;
  compatibleVehicles: readonly VehicleCategory[];
  facilities: readonly ParkingFacility[];
  securityInfo: string;
  operatingHours: string;
  ownerPlaceholderName: string;
  ownerPlaceholderRole: string;
  imageUrl: string;
  description: string;
}

export interface PopularDemoLocation {
  id: string;
  name: string;
  district: string;
  demoCountLabel: string;
}

export type DriverSearchMode = 'manual' | 'nearby';

export interface DriverSearchCriteria {
  location: string;
  date: string;
  arrivalTime: string;
  vehicleCategory: VehicleCategory | 'all';
  searchMode: DriverSearchMode;
}

export interface ParkingFilterCriteria {
  vehicleCategory: VehicleCategory | 'all';
  maxHourlyRate: number | null;
  radiusKm: number | null;
  coverage: ParkingCoverageType | 'all';
  evChargingOnly: boolean;
  securityOnly: boolean;
  twentyFourHourOnly: boolean;
  sortBy: ParkingSortOption;
}

export type DemoBookingStatus = 'upcoming' | 'past';

export interface DemoBookingItem {
  id: string;
  parkingId: string;
  parkingName: string;
  area: string;
  dateLabel: string;
  timeRangeLabel: string;
  durationHours: number;
  vehicleLabel: string;
  estimatedTotal: number;
  status: DemoBookingStatus;
  statusLabel: string;
}
