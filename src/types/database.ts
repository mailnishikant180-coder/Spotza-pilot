/**
 * SPOTZA PostgreSQL & Supabase Typed Schema Definitions (Structure 06).
 * Matches `supabase/migrations/0001_initial_schema.sql` and `0002_rls_policies.sql`.
 *
 * All table row/insert/update definitions use TypeScript `type` aliases so they
 * structurally satisfy `@supabase/supabase-js` `GenericTable` without `any`.
 */

export type DbAccountStatus =
  | 'pending_verification'
  | 'active'
  | 'suspended'
  | 'deactivated';

export type DbUserRole =
  | 'driver'
  | 'individual_owner'
  | 'business_partner'
  | 'admin';

export type DbVehicleType = 'two_wheeler' | 'car' | 'suv' | 'commercial';

export type DbBusinessStatus =
  | 'pending_verification'
  | 'active'
  | 'suspended'
  | 'inactive';

export type DbLocationSource = 'manual' | 'gps' | 'map_pin';

export type DbListingStatus = 'draft' | 'active' | 'paused' | 'unavailable';

export type DbSpaceStatus =
  | 'available'
  | 'occupied'
  | 'maintenance'
  | 'inactive';

export type DbFacilityType =
  | 'cctv'
  | 'security_guard'
  | 'covered_parking'
  | 'lighting'
  | 'ev_charging'
  | 'twenty_four_hour_access'
  | 'accessible_parking'
  | 'controlled_entry';

export type DbPricingUnit = 'hourly' | 'daily' | 'monthly';

export type DbBookingStatus =
  | 'pending'
  | 'confirmed'
  | 'active'
  | 'completed'
  | 'cancelled'
  | 'expired';

export type DbEnquiryStatus = 'new' | 'reviewing' | 'contacted' | 'archived';

export type DbPaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'refunded'
  | 'cash_due';

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  profile_photo_url: string | null;
  account_status: DbAccountStatus;
  created_at: string;
  updated_at: string;
};

export type ProfileInsert = {
  id: string;
  full_name?: string;
  email?: string | null;
  phone?: string | null;
  profile_photo_url?: string | null;
  account_status?: DbAccountStatus;
};

export type ProfileUpdate = {
  full_name?: string;
  email?: string | null;
  phone?: string | null;
  profile_photo_url?: string | null;
};

export type UserRoleRow = {
  id: string;
  user_id: string;
  role: DbUserRole;
  created_at: string;
};

export type UserRoleInsert = {
  id?: string;
  user_id: string;
  role: Exclude<DbUserRole, 'admin'>;
};

export type VehicleRow = {
  id: string;
  user_id: string;
  vehicle_type: DbVehicleType;
  registration_number: string;
  nickname: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type VehicleInsert = {
  id?: string;
  user_id: string;
  vehicle_type: DbVehicleType;
  registration_number: string;
  nickname?: string | null;
  is_default?: boolean;
};

export type VehicleUpdate = {
  vehicle_type?: DbVehicleType;
  registration_number?: string;
  nickname?: string | null;
  is_default?: boolean;
};

export type BusinessProfileRow = {
  id: string;
  owner_user_id: string;
  business_name: string;
  business_type: string;
  contact_email: string;
  contact_phone: string;
  business_status: DbBusinessStatus;
  created_at: string;
  updated_at: string;
};

export type BusinessProfileInsert = {
  id?: string;
  owner_user_id: string;
  business_name: string;
  business_type: string;
  contact_email: string;
  contact_phone: string;
  business_status?: DbBusinessStatus;
};

export type BusinessProfileUpdate = {
  business_name?: string;
  business_type?: string;
  contact_email?: string;
  contact_phone?: string;
};

export type ParkingPropertyRow = {
  id: string;
  owner_user_id: string;
  business_profile_id: string | null;
  property_name: string;
  property_type: string;
  description: string;
  country: string;
  state: string;
  city: string;
  locality: string;
  street_address: string;
  building_name: string | null;
  landmark: string | null;
  pincode: string;
  parking_entrance_description: string | null;
  latitude: number | null;
  longitude: number | null;
  location_accuracy_meters: number | null;
  location_source: DbLocationSource;
  location_confirmed: boolean;
  location_point: unknown;
  created_at: string;
  updated_at: string;
};

export type ParkingPropertyInsert = {
  id?: string;
  owner_user_id: string;
  business_profile_id?: string | null;
  property_name: string;
  property_type: string;
  description?: string;
  country?: string;
  state: string;
  city: string;
  locality: string;
  street_address: string;
  building_name?: string | null;
  landmark?: string | null;
  pincode: string;
  parking_entrance_description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location_accuracy_meters?: number | null;
  location_source?: DbLocationSource;
  location_confirmed?: boolean;
};

export type ParkingPropertyUpdate = Partial<
  Omit<ParkingPropertyInsert, 'id' | 'owner_user_id'>
>;

export type ParkingListingRow = {
  id: string;
  property_id: string;
  owner_user_id: string;
  title: string;
  description: string;
  parking_category: string;
  covered: boolean;
  total_capacity: number;
  status: DbListingStatus;
  created_at: string;
  updated_at: string;
};

export type ParkingListingInsert = {
  id?: string;
  property_id: string;
  owner_user_id: string;
  title: string;
  description?: string;
  parking_category: string;
  covered?: boolean;
  total_capacity: number;
  status?: DbListingStatus;
};

export type ParkingListingUpdate = {
  title?: string;
  description?: string;
  parking_category?: string;
  covered?: boolean;
  total_capacity?: number;
  status?: DbListingStatus;
};

export type ParkingSpaceRow = {
  id: string;
  listing_id: string;
  space_identifier: string;
  vehicle_category: DbVehicleType;
  status: DbSpaceStatus;
  created_at: string;
  updated_at: string;
};

export type ParkingSpaceInsert = {
  id?: string;
  listing_id: string;
  space_identifier: string;
  vehicle_category: DbVehicleType;
  status?: DbSpaceStatus;
};

export type ParkingSpaceUpdate = {
  space_identifier?: string;
  vehicle_category?: DbVehicleType;
  status?: DbSpaceStatus;
};

export type ParkingFacilityRow = {
  id: string;
  listing_id: string;
  facility_type: DbFacilityType;
  created_at: string;
};

export type ParkingFacilityInsert = {
  id?: string;
  listing_id: string;
  facility_type: DbFacilityType;
};

export type ParkingPricingRow = {
  id: string;
  listing_id: string;
  vehicle_category: DbVehicleType;
  pricing_unit: DbPricingUnit;
  amount: number;
  currency: string;
  minimum_duration: number;
  maximum_duration: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ParkingPricingInsert = {
  id?: string;
  listing_id: string;
  vehicle_category: DbVehicleType;
  pricing_unit: DbPricingUnit;
  amount: number;
  currency?: string;
  minimum_duration?: number;
  maximum_duration?: number | null;
  is_active?: boolean;
};

export type ParkingPricingUpdate = {
  amount?: number;
  currency?: string;
  minimum_duration?: number;
  maximum_duration?: number | null;
  is_active?: boolean;
};

export type ParkingImageRow = {
  id: string;
  listing_id: string;
  storage_path: string;
  image_url: string | null;
  display_order: number;
  created_at: string;
};

export type ParkingImageInsert = {
  id?: string;
  listing_id: string;
  storage_path: string;
  image_url?: string | null;
  display_order?: number;
};

export type ParkingAvailabilityRow = {
  id: string;
  listing_id: string;
  day_of_week: number;
  opening_time: string;
  closing_time: string;
  available_capacity: number;
  is_available: boolean;
  created_at: string;
  updated_at: string;
};

export type ParkingAvailabilityInsert = {
  id?: string;
  listing_id: string;
  day_of_week: number;
  opening_time: string;
  closing_time: string;
  available_capacity: number;
  is_available?: boolean;
};

export type ParkingAvailabilityUpdate = {
  opening_time?: string;
  closing_time?: string;
  available_capacity?: number;
  is_available?: boolean;
};

export type ParkingBlockedDateRow = {
  id: string;
  listing_id: string;
  start_datetime: string;
  end_datetime: string;
  reason: string | null;
  created_at: string;
};

export type ParkingBlockedDateInsert = {
  id?: string;
  listing_id: string;
  start_datetime: string;
  end_datetime: string;
  reason?: string | null;
};

export type SavedParkingRow = {
  id: string;
  user_id: string;
  listing_id: string;
  created_at: string;
};

export type SavedParkingInsert = {
  id?: string;
  user_id: string;
  listing_id: string;
};

export type BookingRow = {
  id: string;
  booking_reference: string;
  driver_user_id: string;
  listing_id: string;
  parking_space_id: string | null;
  vehicle_id: string | null;
  start_datetime: string;
  end_datetime: string;
  vehicle_category: DbVehicleType;
  booking_duration_mode: DbPricingUnit;
  base_amount: number;
  service_fee_amount: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  booking_status: DbBookingStatus;
  payment_status: DbPaymentStatus;
  payment_method: string | null;
  created_at: string;
  updated_at: string;
};

export type BookingInsert = {
  id?: string;
  booking_reference: string;
  driver_user_id: string;
  listing_id: string;
  parking_space_id?: string | null;
  vehicle_id?: string | null;
  start_datetime: string;
  end_datetime: string;
  vehicle_category: DbVehicleType;
  booking_duration_mode?: DbPricingUnit;
  base_amount: number;
  service_fee_amount?: number;
  tax_amount?: number;
  total_amount: number;
  currency?: string;
  booking_status?: DbBookingStatus;
  payment_status?: DbPaymentStatus;
  payment_method?: string | null;
};

export type BookingUpdate = {
  booking_status?: DbBookingStatus;
  payment_status?: DbPaymentStatus;
  payment_method?: string | null;
};

export type CreateAtomicBookingResultRow = {
  booking_id: string | null;
  booking_reference: string | null;
  booking_status: string;
  error_code: string | null;
  error_message: string | null;
};

export type BusinessEnquiryRow = {
  id: string;
  contact_name: string;
  organization_name: string;
  work_email: string;
  phone: string | null;
  property_type: string;
  city: string;
  approximate_capacity: number | null;
  message: string | null;
  enquiry_status: DbEnquiryStatus;
  created_at: string;
};

export type BusinessEnquiryInsert = {
  id?: string;
  contact_name: string;
  organization_name: string;
  work_email: string;
  phone?: string | null;
  property_type: string;
  city: string;
  approximate_capacity?: number | null;
  message?: string | null;
  enquiry_status?: 'new';
};

export type PlatformSettingRow = {
  id: string;
  setting_key: string;
  setting_value: Record<string, unknown>;
  description: string | null;
  is_public: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type FeatureFlagRow = {
  feature_key: string;
  feature_name: string;
  description: string;
  is_enabled: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type FeatureFlagInsert = {
  feature_key: string;
  feature_name: string;
  description?: string;
  is_enabled?: boolean;
  updated_by?: string | null;
};

export type FeatureFlagUpdate = {
  feature_name?: string;
  description?: string;
  is_enabled?: boolean;
  updated_by?: string | null;
};

export type PublicParkingDiscoveryRow = {
  listing_id: string;
  property_id: string;
  title: string;
  description: string;
  parking_category: string;
  covered: boolean;
  total_capacity: number;
  property_type: string;
  country: string;
  state: string;
  city: string;
  locality: string;
  landmark: string | null;
  parking_entrance_description: string | null;
  latitude: number | null;
  longitude: number | null;
  location_confirmed: boolean;
  created_at: string;
};

export type NearbyListingResultRow = {
  listing_id: string;
  property_id: string;
  title: string;
  description: string;
  parking_category: string;
  covered: boolean;
  total_capacity: number;
  property_type: string;
  country: string;
  state: string;
  city: string;
  locality: string;
  landmark: string | null;
  parking_entrance_description: string | null;
  latitude: number | null;
  longitude: number | null;
  location_confirmed: boolean;
  distance_km: number | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      user_roles: {
        Row: UserRoleRow;
        Insert: UserRoleInsert;
        Update: Record<string, never>;
        Relationships: [];
      };
      vehicles: {
        Row: VehicleRow;
        Insert: VehicleInsert;
        Update: VehicleUpdate;
        Relationships: [];
      };
      business_profiles: {
        Row: BusinessProfileRow;
        Insert: BusinessProfileInsert;
        Update: BusinessProfileUpdate;
        Relationships: [];
      };
      parking_properties: {
        Row: ParkingPropertyRow;
        Insert: ParkingPropertyInsert;
        Update: ParkingPropertyUpdate;
        Relationships: [];
      };
      parking_listings: {
        Row: ParkingListingRow;
        Insert: ParkingListingInsert;
        Update: ParkingListingUpdate;
        Relationships: [];
      };
      parking_spaces: {
        Row: ParkingSpaceRow;
        Insert: ParkingSpaceInsert;
        Update: ParkingSpaceUpdate;
        Relationships: [];
      };
      parking_facilities: {
        Row: ParkingFacilityRow;
        Insert: ParkingFacilityInsert;
        Update: Record<string, never>;
        Relationships: [];
      };
      parking_pricing: {
        Row: ParkingPricingRow;
        Insert: ParkingPricingInsert;
        Update: ParkingPricingUpdate;
        Relationships: [];
      };
      parking_images: {
        Row: ParkingImageRow;
        Insert: ParkingImageInsert;
        Update: {
          image_url?: string | null;
          display_order?: number;
        };
        Relationships: [];
      };
      parking_availability: {
        Row: ParkingAvailabilityRow;
        Insert: ParkingAvailabilityInsert;
        Update: ParkingAvailabilityUpdate;
        Relationships: [];
      };
      parking_blocked_dates: {
        Row: ParkingBlockedDateRow;
        Insert: ParkingBlockedDateInsert;
        Update: Record<string, never>;
        Relationships: [];
      };
      saved_parking: {
        Row: SavedParkingRow;
        Insert: SavedParkingInsert;
        Update: Record<string, never>;
        Relationships: [];
      };
      bookings: {
        Row: BookingRow;
        Insert: BookingInsert;
        Update: BookingUpdate;
        Relationships: [];
      };
      business_enquiries: {
        Row: BusinessEnquiryRow;
        Insert: BusinessEnquiryInsert;
        Update: Record<string, never>;
        Relationships: [];
      };
      platform_settings: {
        Row: PlatformSettingRow;
        Insert: {
          setting_key: string;
          setting_value: Record<string, unknown>;
          description?: string | null;
          is_public?: boolean;
          updated_by?: string | null;
        };
        Update: {
          setting_value?: Record<string, unknown>;
          description?: string | null;
          is_public?: boolean;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      feature_flags: {
        Row: FeatureFlagRow;
        Insert: FeatureFlagInsert;
        Update: FeatureFlagUpdate;
        Relationships: [];
      };
    };
    Views: {
      public_parking_discovery: {
        Row: PublicParkingDiscoveryRow;
        Relationships: [];
      };
    };
    Functions: {
      calculate_distance_km: {
        Args: {
          lat1: number | null;
          lon1: number | null;
          lat2: number | null;
          lon2: number | null;
        };
        Returns: number | null;
      };
      search_nearby_listings: {
        Args: {
          search_lat?: number | null;
          search_lng?: number | null;
          radius_km?: number;
          target_city?: string | null;
          target_locality?: string | null;
          limit_count?: number;
        };
        Returns: NearbyListingResultRow[];
      };
      is_feature_enabled: {
        Args: {
          target_feature_key: string;
        };
        Returns: boolean;
      };
      create_atomic_booking: {
        Args: {
          p_driver_user_id: string;
          p_listing_id: string;
          p_parking_space_id: string | null;
          p_vehicle_id: string | null;
          p_start_datetime: string;
          p_end_datetime: string;
          p_vehicle_category: string;
          p_duration_mode: string;
          p_base_amount: number;
          p_service_fee_amount: number;
          p_tax_amount: number;
          p_total_amount: number;
          p_booking_reference: string;
        };
        Returns: CreateAtomicBookingResultRow[];
      };
    };
  };
};
