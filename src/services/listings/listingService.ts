import type {
  DbFacilityType,
  NearbyListingResultRow,
  ParkingFacilityRow,
  ParkingImageInsert,
  ParkingImageRow,
  ParkingListingInsert,
  ParkingListingRow,
  ParkingListingUpdate,
  ParkingPricingInsert,
  ParkingPricingRow,
  ParkingSpaceInsert,
  ParkingSpaceRow,
  PublicParkingDiscoveryRow,
} from '@/src/types/database';
import {
  createValidationError,
  mapSupabaseError,
  okResult,
  resolveConfiguredClient,
  type ServiceResult,
} from '../supabase/serviceUtils';

export interface PublicListingFilters {
  city?: string;
  locality?: string;
  coveredOnly?: boolean;
  evChargingOnly?: boolean;
  availableEvChargerOnly?: boolean;
  securityOnly?: boolean;
  twentyFourHourOnly?: boolean;
  limit?: number;
}

export interface NearbySearchQuery {
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  city?: string;
  locality?: string;
  evChargingOnly?: boolean;
  availableEvChargerOnly?: boolean;
  limit?: number;
}

/**
 * Queries approved public listings via the safe `public_parking_discovery` view.
 * Never exposes owner phone numbers or private residential street addresses.
 */
export async function getPublicParkingListings(
  filters: PublicListingFilters = {}
): Promise<ServiceResult<readonly PublicParkingDiscoveryRow[]>> {
  const resolved = resolveConfiguredClient<readonly PublicParkingDiscoveryRow[]>();
  if (!resolved.ready) return resolved.failure;

  let query = resolved.client
    .from('public_parking_discovery')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(filters.limit ?? 50);

  if (filters.city?.trim()) {
    query = query.ilike('city', filters.city.trim());
  }
  if (filters.locality?.trim()) {
    query = query.ilike('locality', `%${filters.locality.trim()}%`);
  }
  if (filters.coveredOnly) {
    query = query.eq('covered', true);
  }
  if (filters.evChargingOnly) {
    query = query.eq('has_ev_charging', true);
  }
  if (filters.availableEvChargerOnly) {
    query = query.gt('available_ev_charger_count', 0);
  }
  if (filters.twentyFourHourOnly) {
    query = query.contains('facilities', ['twenty_four_hour_access']);
  }

  const { data, error } = await query;
  if (error) {
    return mapSupabaseError(error, 'Failed to load public parking listings.');
  }

  const rows = (data ?? []).filter((item) => {
    if (filters.securityOnly) {
      const facs = item.facilities ?? [];
      return (
        facs.includes('cctv') ||
        facs.includes('security_guard') ||
        facs.includes('controlled_entry')
      );
    }
    return true;
  });

  return okResult(rows);
}

/**
 * Prepared PostGIS nearby-search RPC wrapper with EV capability filters.
 */
export async function searchNearbyListings(
  query: NearbySearchQuery
): Promise<ServiceResult<readonly NearbyListingResultRow[]>> {
  const resolved = resolveConfiguredClient<readonly NearbyListingResultRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client.rpc('search_nearby_listings', {
    search_lat: query.latitude ?? null,
    search_lng: query.longitude ?? null,
    radius_km: query.radiusKm ?? 10,
    target_city: query.city?.trim() || null,
    target_locality: query.locality?.trim() || null,
    limit_count: query.limit ?? 50,
    require_ev_charging: Boolean(query.evChargingOnly),
    require_available_ev_charger: Boolean(query.availableEvChargerOnly),
  });

  if (error) {
    return mapSupabaseError(error, 'Failed to execute nearby parking search.');
  }

  return okResult(data ?? []);
}

export async function getOwnerListings(
  ownerUserId: string
): Promise<ServiceResult<readonly ParkingListingRow[]>> {
  if (!ownerUserId.trim()) {
    return createValidationError('Owner user ID is required.');
  }

  const resolved = resolveConfiguredClient<readonly ParkingListingRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_listings')
    .select('*')
    .eq('owner_user_id', ownerUserId)
    .order('created_at', { ascending: false });

  if (error) {
    return mapSupabaseError(error, 'Failed to load owner parking listings.');
  }

  return okResult(data ?? []);
}

export async function createParkingListing(
  payload: ParkingListingInsert
): Promise<ServiceResult<ParkingListingRow>> {
  if (!payload.title.trim() || payload.total_capacity < 1) {
    return createValidationError(
      'Listing title and positive total capacity are required.'
    );
  }

  const resolved = resolveConfiguredClient<ParkingListingRow>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_listings')
    .insert({
      ...payload,
      status: payload.status ?? 'draft',
    })
    .select('*')
    .single();

  if (error) {
    return mapSupabaseError(error, 'Failed to create parking listing.');
  }

  return okResult(data);
}

export async function updateParkingListing(
  listingId: string,
  updates: ParkingListingUpdate
): Promise<ServiceResult<ParkingListingRow>> {
  if (!listingId.trim()) {
    return createValidationError('Listing ID is required.');
  }

  const resolved = resolveConfiguredClient<ParkingListingRow>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_listings')
    .update(updates)
    .eq('id', listingId)
    .select('*')
    .single();

  if (error) {
    return mapSupabaseError(error, 'Failed to update parking listing.');
  }

  return okResult(data);
}

export async function getListingSpaces(
  listingId: string
): Promise<ServiceResult<readonly ParkingSpaceRow[]>> {
  if (!listingId.trim()) {
    return createValidationError('Listing ID is required.');
  }

  const resolved = resolveConfiguredClient<readonly ParkingSpaceRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_spaces')
    .select('*')
    .eq('listing_id', listingId)
    .order('space_identifier', { ascending: true });

  if (error) {
    return mapSupabaseError(error, 'Failed to load parking spaces.');
  }

  return okResult(data ?? []);
}

export async function createParkingSpace(
  payload: ParkingSpaceInsert
): Promise<ServiceResult<ParkingSpaceRow>> {
  if (!payload.listing_id.trim() || !payload.space_identifier.trim()) {
    return createValidationError(
      'Listing ID and space identifier are required.'
    );
  }

  const resolved = resolveConfiguredClient<ParkingSpaceRow>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_spaces')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    return mapSupabaseError(error, 'Failed to create parking space.');
  }

  return okResult(data);
}

export async function getListingFacilities(
  listingId: string
): Promise<ServiceResult<readonly ParkingFacilityRow[]>> {
  if (!listingId.trim()) {
    return createValidationError('Listing ID is required.');
  }

  const resolved = resolveConfiguredClient<readonly ParkingFacilityRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_facilities')
    .select('*')
    .eq('listing_id', listingId);

  if (error) {
    return mapSupabaseError(error, 'Failed to load listing facilities.');
  }

  return okResult(data ?? []);
}

export async function setListingFacilities(
  listingId: string,
  facilities: readonly DbFacilityType[]
): Promise<ServiceResult<readonly ParkingFacilityRow[]>> {
  if (!listingId.trim()) {
    return createValidationError('Listing ID is required.');
  }

  const resolved = resolveConfiguredClient<readonly ParkingFacilityRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { error: deleteError } = await resolved.client
    .from('parking_facilities')
    .delete()
    .eq('listing_id', listingId);

  if (deleteError) {
    return mapSupabaseError(deleteError, 'Failed to update listing facilities.');
  }

  if (facilities.length === 0) {
    return okResult([]);
  }

  const uniqueFacilities = Array.from(new Set(facilities));
  const { data, error } = await resolved.client
    .from('parking_facilities')
    .insert(
      uniqueFacilities.map((facility_type) => ({
        listing_id: listingId,
        facility_type,
      }))
    )
    .select('*');

  if (error) {
    return mapSupabaseError(error, 'Failed to save listing facilities.');
  }

  return okResult(data ?? []);
}

export async function getListingPricing(
  listingId: string
): Promise<ServiceResult<readonly ParkingPricingRow[]>> {
  if (!listingId.trim()) {
    return createValidationError('Listing ID is required.');
  }

  const resolved = resolveConfiguredClient<readonly ParkingPricingRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_pricing')
    .select('*')
    .eq('listing_id', listingId)
    .eq('is_active', true);

  if (error) {
    return mapSupabaseError(error, 'Failed to load listing pricing.');
  }

  return okResult(data ?? []);
}

export async function upsertListingPricing(
  payload: ParkingPricingInsert
): Promise<ServiceResult<ParkingPricingRow>> {
  if (payload.amount < 0) {
    return createValidationError('Pricing amount cannot be negative.');
  }

  const resolved = resolveConfiguredClient<ParkingPricingRow>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_pricing')
    .insert({
      ...payload,
      currency: (payload.currency ?? 'INR').toUpperCase(),
      is_active: payload.is_active ?? true,
    })
    .select('*')
    .single();

  if (error) {
    return mapSupabaseError(error, 'Failed to save listing pricing.');
  }

  return okResult(data);
}

export async function getListingImages(
  listingId: string
): Promise<ServiceResult<readonly ParkingImageRow[]>> {
  if (!listingId.trim()) {
    return createValidationError('Listing ID is required.');
  }

  const resolved = resolveConfiguredClient<readonly ParkingImageRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_images')
    .select('*')
    .eq('listing_id', listingId)
    .order('display_order', { ascending: true });

  if (error) {
    return mapSupabaseError(error, 'Failed to load listing images.');
  }

  return okResult(data ?? []);
}

export async function registerListingImage(
  payload: ParkingImageInsert
): Promise<ServiceResult<ParkingImageRow>> {
  if (!payload.listing_id.trim() || !payload.storage_path.trim()) {
    return createValidationError('Listing ID and storage path are required.');
  }

  const resolved = resolveConfiguredClient<ParkingImageRow>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('parking_images')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    return mapSupabaseError(error, 'Failed to register parking image.');
  }

  return okResult(data);
}
