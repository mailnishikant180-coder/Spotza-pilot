import type {
  DemoParkingSpace,
  ParkingFilterCriteria,
} from '../types/driver.types';

/**
 * Pure client-side filtering and sorting helper for demo parking listings.
 */
export function filterAndSortParkingSpaces(
  spaces: readonly DemoParkingSpace[],
  locationQuery: string,
  filters: ParkingFilterCriteria
): DemoParkingSpace[] {
  const normalizedQuery = locationQuery.trim().toLowerCase();

  const filtered = spaces.filter((space) => {
    if (normalizedQuery) {
      const matchesLocation =
        space.name.toLowerCase().includes(normalizedQuery) ||
        space.area.toLowerCase().includes(normalizedQuery) ||
        space.address.toLowerCase().includes(normalizedQuery) ||
        space.parkingType.toLowerCase().includes(normalizedQuery);

      if (!matchesLocation) return false;
    }

    if (
      filters.vehicleCategory !== 'all' &&
      !space.compatibleVehicles.includes(filters.vehicleCategory)
    ) {
      return false;
    }

    if (
      filters.maxHourlyRate !== null &&
      space.hourlyRate > filters.maxHourlyRate
    ) {
      return false;
    }

    if (
      filters.radiusKm !== null &&
      space.distanceKm > filters.radiusKm
    ) {
      return false;
    }

    if (
      filters.coverage !== 'all' &&
      space.coverage !== filters.coverage
    ) {
      return false;
    }

    if (
      filters.evChargingOnly &&
      !space.facilities.includes('ev-charging')
    ) {
      return false;
    }

    if (
      filters.securityOnly &&
      !space.facilities.includes('cctv-security') &&
      !space.facilities.includes('gated-entry')
    ) {
      return false;
    }

    if (
      filters.twentyFourHourOnly &&
      !space.facilities.includes('24-hour-access')
    ) {
      return false;
    }

    return true;
  });

  const sorted = [...filtered];

  switch (filters.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => a.hourlyRate - b.hourlyRate);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.hourlyRate - a.hourlyRate);
      break;
    case 'distance-asc':
      sorted.sort((a, b) => a.distanceKm - b.distanceKm);
      break;
    case 'recommended':
    default:
      break;
  }

  return sorted;
}

export function calculateEstimatedBookingPrice(
  hourlyRate: number,
  dailyCap: number,
  durationHours: number
): {
  subtotal: number;
  serviceEstimate: number;
  total: number;
  cappedApplied: boolean;
} {
  const rawSubtotal = hourlyRate * durationHours;
  const cappedApplied = durationHours >= 6 && rawSubtotal > dailyCap;
  const subtotal = cappedApplied ? dailyCap : rawSubtotal;
  const serviceEstimate = Number((subtotal * 0.08).toFixed(2));
  const total = Number((subtotal + serviceEstimate).toFixed(2));

  return {
    subtotal: Number(subtotal.toFixed(2)),
    serviceEstimate,
    total,
    cappedApplied,
  };
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
