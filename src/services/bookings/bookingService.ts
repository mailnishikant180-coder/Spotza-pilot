import { resolveConfiguredClient, failResult, okResult, mapSupabaseError, type ServiceResult } from '../supabase/serviceUtils';

export interface BookingCreationParams {
  driverUserId: string;
  listingId: string;
  parkingSpaceId?: string | null;
  vehicleId?: string | null;
  startDatetime: string;
  endDatetime: string;
  vehicleCategory: string;
  durationMode: 'hourly' | 'daily' | 'monthly';
  baseAmount: number;
  serviceFeeAmount: number;
  taxAmount: number;
  totalAmount: number;
  bookingReference: string;
}

export interface BookingRecord {
  id: string;
  bookingReference: string;
  driverUserId: string;
  listingId: string;
  parkingSpaceId?: string | null;
  vehicleId?: string | null;
  startDatetime: string;
  endDatetime: string;
  vehicleCategory: string;
  bookingDurationMode: string;
  baseAmount: number;
  serviceFeeAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  bookingStatus: string;
  paymentStatus: string;
  paymentMethod?: string;
  createdAt: string;
}

export const bookingService = {
  async createAtomicBooking(params: BookingCreationParams): Promise<ServiceResult<{ bookingId: string; bookingReference: string }>> {
    const resolved = resolveConfiguredClient<{ bookingId: string; bookingReference: string }>();
    if (!resolved.ready) {
      return resolved.failure;
    }

    const clientAny = resolved.client as any;
    const { data, error } = await clientAny.rpc('create_atomic_booking', {
      p_driver_user_id: params.driverUserId,
      p_listing_id: params.listingId,
      p_parking_space_id: params.parkingSpaceId ?? null,
      p_vehicle_id: params.vehicleId ?? null,
      p_start_datetime: params.startDatetime,
      p_end_datetime: params.endDatetime,
      p_vehicle_category: params.vehicleCategory,
      p_duration_mode: params.durationMode,
      p_base_amount: params.baseAmount,
      p_service_fee_amount: params.serviceFeeAmount,
      p_tax_amount: params.taxAmount,
      p_total_amount: params.totalAmount,
      p_booking_reference: params.bookingReference,
    });

    if (error) {
      return mapSupabaseError(error, 'Failed to create atomic booking due to database error.');
    }

    const rows = data as any[];
    if (!rows || rows.length === 0 || rows[0]?.booking_status === 'error') {
      const errRow = rows?.[0];
      return failResult(
        'CONFLICT',
        errRow?.error_message || 'Booking failed due to slot conflict or inactive listing.',
        'supabase',
        errRow?.error_code
      );
    }

    return okResult({
      bookingId: rows[0].booking_id,
      bookingReference: rows[0].booking_reference,
    });
  },

  async fetchBookingsForUser(userId: string): Promise<ServiceResult<BookingRecord[]>> {
    const resolved = resolveConfiguredClient<BookingRecord[]>();
    if (!resolved.ready) {
      return resolved.failure;
    }

    const clientAny = resolved.client as any;
    const { data, error } = await clientAny
      .from('bookings')
      .select('*')
      .eq('driver_user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      return mapSupabaseError(error, 'Failed to fetch bookings.');
    }

    const mapped: BookingRecord[] = (data || []).map((b: any) => ({
      id: b.id,
      bookingReference: b.booking_reference,
      driverUserId: b.driver_user_id,
      listingId: b.listing_id,
      parkingSpaceId: b.parking_space_id,
      vehicleId: b.vehicle_id,
      startDatetime: b.start_datetime,
      endDatetime: b.end_datetime,
      vehicleCategory: b.vehicle_category,
      bookingDurationMode: b.booking_duration_mode,
      baseAmount: Number(b.base_amount),
      serviceFeeAmount: Number(b.service_fee_amount || 0),
      taxAmount: Number(b.tax_amount || 0),
      totalAmount: Number(b.total_amount),
      currency: b.currency || 'INR',
      bookingStatus: b.booking_status,
      paymentStatus: b.payment_status,
      paymentMethod: b.payment_method,
      createdAt: b.created_at,
    }));

    return okResult(mapped);
  },
};
