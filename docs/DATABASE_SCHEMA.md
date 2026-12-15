# SPOTZA Database Schema Reference (Structure 06)

Normalized PostgreSQL schema defined in `supabase/migrations/0001_initial_schema.sql`, secured in `0002_rls_policies.sql`, and paired with Supabase Storage in `0003_storage_buckets_and_policies.sql`.

---

## Entity-Relationship Overview

```text
auth.users (Supabase Auth — Structure 07)
  └── 1:1 ──> profiles
                ├── 1:N ──> user_roles (driver | individual_owner | business_partner | admin)
                ├── 1:N ──> vehicles (two_wheeler | car | suv | commercial)
                ├── 1:N ──> business_profiles
                │             └── 1:N (optional) ──> parking_properties
                ├── 1:N ──> parking_properties ──────┘
                │             └── 1:N ──> parking_listings
                │                           ├── 1:N ──> parking_spaces
                │                           ├── 1:N ──> parking_facilities
                │                           ├── 1:N ──> parking_pricing (NUMERIC(10,2), default INR)
                │                           ├── 1:N ──> parking_images (paths in parking-images bucket)
                │                           ├── 1:N ──> parking_availability (day_of_week 0..6)
                │                           ├── 1:N ──> parking_blocked_dates
                │                           ├── 1:N <── saved_parking <── N:1 profiles
                │                           └── 1:N <── bookings (ON DELETE RESTRICT) <── N:1 profiles & vehicles
                └── 1:N ──> platform_settings (updated_by)

business_enquiries (standalone write-only public intake; admin-only reads)
```

---

## Tables Summary

| Table | Purpose | Primary Key / FKs | Delete Behaviour | RLS Summary |
| --- | --- | --- | --- | --- |
| `profiles` | Customer profile linked to Supabase user (no passwords) | `id -> auth.users(id)` | `CASCADE` | Own profile or `admin` |
| `user_roles` | Granted roles separate from active UI role | `user_id -> profiles(id)`, `UNIQUE(user_id, role)` | `CASCADE` | Own roles or `admin`; self-granting `admin` blocked |
| `vehicles` | Driver registered vehicles (`is_default` unique partial index) | `user_id -> profiles(id)` | `CASCADE` | Strictly owner (`user_id = auth.uid()`) |
| `business_profiles` | Commercial entity metadata separate from personal profile | `owner_user_id -> profiles(id)` | `RESTRICT` | Owner (`owner_user_id = auth.uid()`) or `admin` |
| `parking_properties` | Physical properties, separated address, nullable GPS + PostGIS `location_point` | `owner_user_id -> profiles(id)`, `business_profile_id -> business_profiles(id)` | `RESTRICT` / `SET NULL` | Direct access strictly owner/business/admin; public fields projected via `public_parking_discovery` |
| `parking_listings` | Bookable parking offer under a property | `property_id -> parking_properties(id)`, `owner_user_id -> profiles(id)` | `CASCADE` / `RESTRICT` | `status = 'active'` readable publicly; mutations strictly owner/business/admin |
| `parking_spaces` | Individual bay inventory inside a listing | `listing_id -> parking_listings(id)`, `UNIQUE(listing_id, space_identifier)` | `CASCADE` | Owner/business/admin |
| `parking_facilities` | Normalized facility flags (`cctv`, `ev_charging`, etc.) | `listing_id -> parking_listings(id)`, `UNIQUE(listing_id, facility_type)` | `CASCADE` | Public read for active listings; owner/admin writes |
| `parking_pricing` | Fixed-point decimal pricing (`hourly`, `daily`, `monthly`, default `INR`) | `listing_id -> parking_listings(id)` | `CASCADE` | Public read for active pricing on active listings; owner/admin writes |
| `parking_images` | Storage path references to `parking-images` bucket | `listing_id -> parking_listings(id)` | `CASCADE` | Public read for active listings; owner/admin writes |
| `parking_availability` | Weekly opening/closing hours & capacity | `listing_id -> parking_listings(id)`, `UNIQUE(listing_id, day_of_week)` | `CASCADE` | Public read for active listings; owner/admin writes |
| `parking_blocked_dates` | Owner maintenance/unavailable date ranges | `listing_id -> parking_listings(id)` | `CASCADE` | Strictly owner/business/admin |
| `saved_parking` | Driver bookmarked listings (`UNIQUE(user_id, listing_id)`) | `user_id -> profiles(id)`, `listing_id -> parking_listings(id)` | `CASCADE` | Strictly owning user (`user_id = auth.uid()`) |
| `bookings` | Future booking ledger (schema prepared for Structure 10) | `driver_user_id -> profiles(id)`, `listing_id -> parking_listings(id)`, `parking_space_id -> parking_spaces(id)`, `vehicle_id -> vehicles(id)` | `RESTRICT` across all FKs | Driver, listing owner, or `admin` read-only; client mutations blocked until Structure 10 |
| `business_enquiries` | Public commercial partner intake | `id` | N/A | Public write-only (`enquiry_status = 'new'`); `SELECT/UPDATE` admin only |
| `platform_settings` | Controlled key/value JSONB platform configuration | `setting_key` unique, `updated_by -> profiles(id)` | `SET NULL` | Public read only when `is_public = TRUE`; writes admin only |

---

## Views & Spatial Functions

- **`public.public_parking_discovery` (VIEW)**: Projects active `parking_listings` joined with non-sensitive `parking_properties` location attributes (`city`, `locality`, `landmark`, `state`, `country`, `parking_entrance_description`, `latitude`, `longitude`, `location_confirmed`) while hiding `street_address`, `building_name`, `pincode`, and owner contact PII.
- **`public.calculate_distance_km(lat1, lon1, lat2, lon2)`**: Pure SQL Haversine distance utility returning kilometers (`NULL` if any coordinate is missing).
- **`public.search_nearby_listings(search_lat, search_lng, radius_km, target_city, target_locality, limit_count)`**: PostGIS `ST_DWithin` / `ST_Distance` query prepared for Structure 08/09 across Delhi NCR (`Nehru Place`, `Delhi`, `Gurugram`, `Noida`, `Faridabad`, `Ghaziabad`, and wider localities).

---

## Key Indexes

- Foreign-key & lookup indexes on `user_id`, `owner_user_id`, `property_id`, `listing_id`, `driver_user_id`, `booking_status`, and `created_at DESC`.
- Case-insensitive NCR search indexes on `LOWER(parking_properties.city)`, `LOWER(parking_properties.locality)`, and `LOWER(business_enquiries.city)`.
- Partial B-tree index `(latitude, longitude)` and PostGIS `GIST (location_point)` spatial index on `parking_properties`.
- Partial unique indexes enforcing single default vehicle per user (`idx_vehicles_one_default_per_user`) and single active rate per `(listing_id, vehicle_category, pricing_unit)` (`idx_parking_pricing_active_unique`).
