# SPOTZA — Find Your Spot.

Smart parking marketplace platform built with React, TypeScript, Vite, Tailwind CSS, and Supabase (PostgreSQL, Row Level Security, and Storage).

## Current Stage

**Structure 06 — Backend, Database & Storage Architecture**

Builds on Structures 01–05 (Foundation, UI Library, Driver Interface, Owner & Business Partner Interfaces, and Public Marketing Website) by establishing the normalized PostgreSQL schema, RLS security policies, Supabase Storage buckets, typed backend services, and isolated Demo Mode support.

> See [`docs/DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) for the complete entity-relationship specification and table reference.

---

## 1. Backend Architecture

- **Platform**: Supabase (PostgreSQL 15+ with `pgcrypto` and `postgis`, Row Level Security, Supabase Storage) without introducing an unnecessary custom Node/Express API server.
- **Browser Client**: `@supabase/supabase-js` initialized lazily in `src/services/supabase/client.ts` using validated public credentials (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`).
- **Service Layer (`src/services/`)**: UI components never execute inline Supabase queries. Domain logic is encapsulated in:
  - `supabase/config.ts` & `supabase/client.ts` — Environment validation, Demo Mode fallback, singleton client
  - `profiles/profileService.ts` — Customer profiles & business profiles
  - `roles/roleService.ts` — Multi-role assignment (`driver`, `individual_owner`, `business_partner`) with admin escalation blocked
  - `vehicles/vehicleService.ts` — Driver vehicle CRUD
  - `properties/propertyService.ts` — Residential & commercial properties with separated addresses and nullable GPS coordinates
  - `listings/listingService.ts` — Listings, spaces, facilities, pricing, images, safe `public_parking_discovery` queries, and `search_nearby_listings` RPC preparation
  - `availability/availabilityService.ts` — Weekly operating schedules and blocked date ranges
  - `saved-parking/savedParkingService.ts` — Duplicate-protected saved listings
  - `storage/storageService.ts` — Validated uploads, signed URLs, and deletions
  - `enquiries/enquiryService.ts` — Write-only `business_enquiries` intake

---

## 2. Supabase Project Setup Instructions

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Enable **PostGIS** if prompted (also included via `CREATE EXTENSION IF NOT EXISTS "postgis";` in `0001_initial_schema.sql`).
3. Navigate to **Project Settings → API** and copy:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **anon / public key**
4. Never copy or expose the `service_role` key into any `VITE_*` variable or client-side file.

---

## 3. Required Environment Variables

Create a local `.env.local` file (ignored by Git via `.gitignore`) from `.env.example`:

```bash
VITE_APP_NAME="SPOTZA"
VITE_APP_ENV="development"

# Public Supabase client credentials (safe for browser use with RLS enabled)
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-public-anon-key"
```

- **Server-only variable** (`SUPABASE_SERVICE_ROLE_KEY=""`) is reserved strictly for trusted backend/admin tooling and must **never** use a `VITE_` prefix.
- `src/services/supabase/config.ts` validates URL format and blocks any `service_role` / `sb_secret_*` key accidentally placed in `VITE_SUPABASE_ANON_KEY`.

---

## 4. Database Migration Instructions

Version-controlled SQL migrations live in `supabase/migrations/` and must be executed in numeric order:

1. `supabase/migrations/0001_initial_schema.sql` — Extensions, triggers (`updated_at`, PostGIS `location_point`), all 16 normalized tables, constraints, and indexes.
2. `supabase/migrations/0002_rls_policies.sql` — RLS enablement on all tables, authorization helpers (`has_role`, `is_admin`, `owns_property`, `owns_listing`), access policies, `public.public_parking_discovery` view, and NCR geo-search RPCs (`calculate_distance_km`, `search_nearby_listings`).
3. `supabase/migrations/0003_storage_buckets_and_policies.sql` — Storage buckets (`parking-images`, `profile-images`, `business-documents`) and object-level RLS policies.
4. *(Optional development seed)* `supabase/seed.sql` — Non-PII platform defaults (`INR` currency config, Delhi NCR coverage metadata including Nehru Place pilot locality, Delhi, Gurugram, Noida, Faridabad, and Ghaziabad).

### Running via Supabase CLI

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

### Running via Supabase SQL Editor

Execute `0001_initial_schema.sql`, then `0002_rls_policies.sql`, then `0003_storage_buckets_and_policies.sql` sequentially in **SQL Editor**. Optionally run `supabase/seed.sql` for development reference settings.

---

## 5. Storage Bucket Setup

Migration `0003_storage_buckets_and_policies.sql` provisions three private-by-default buckets (`public = false`) protected by `storage.objects` RLS policies:

| Bucket | Max File Size | Allowed MIME Types | Path Convention | Access Rule |
| --- | --- | --- | --- | --- |
| `parking-images` | 5 MB | `image/jpeg`, `image/png`, `image/webp` | `{owner_user_id}/{listing_id}/{file}` | Readable publicly only when linked listing `status = 'active'`; editable by listing owner or admin |
| `profile-images` | 2 MB | `image/jpeg`, `image/png`, `image/webp` | `{user_id}/{file}` | Readable/writable strictly by folder owner (`auth.uid()`) or admin |
| `business-documents` | 10 MB | `application/pdf`, `image/jpeg`, `image/png` | `{owner_user_id}/{business_profile_id}/{file}` | Strictly private to owning business partner or admin |

---

## 6. RLS Security Overview

- **Row Level Security** is enabled on all 16 tables in `public`.
- **Private user data** (`profiles`, `user_roles`, `vehicles`, `business_profiles`, `saved_parking`, `bookings`, `parking_blocked_dates`) requires an authenticated `auth.uid()` matching ownership or admin status.
- **Private owner addresses & contacts**: `parking_properties` is restricted directly to the owner/business owner/admin. Public parking discovery reads from `public.public_parking_discovery` (active listings only, omitting `street_address`, `building_name`, `pincode`, and owner phone/email).
- **Admin protection**: Users cannot insert `'admin'` into `user_roles`.
- **Write-only enquiries**: `business_enquiries` allows public `INSERT` with `enquiry_status = 'new'`, while `SELECT` and `UPDATE` remain restricted exclusively to `admin`.
- **Bookings lock**: Direct client `INSERT`/`UPDATE`/`DELETE` on `bookings` is intentionally omitted until Structure 10 server-side reservation and payment workflows.

---

## 7. Demo Mode Instructions

- When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are left blank, SPOTZA automatically runs in **isolated Demo Mode**:
  - `getSupabaseClient()` returns `null` without crashing.
  - Structures 03–05 render labeled demo data (`src/pages/driver/data/demoDriverData.ts`, `src/data/hostDemoData.ts`) and preview flows.
  - Database services return structured `{ ok: false, error: { code: 'BACKEND_NOT_CONFIGURED' }, source: 'unconfigured' }` errors instead of faking database writes.
  - Demo records are never silently mixed with production PostgreSQL records.

---

## 8. Backend Connection Troubleshooting

| Symptom | Cause & Resolution |
| --- | --- |
| App stays in Demo Mode after adding `.env.local` | Restart Vite (`npm run dev`) so `import.meta.env.VITE_*` reloads, and verify variable names match `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. |
| `INVALID_CONFIG` URL error | Ensure `VITE_SUPABASE_URL` starts with `https://` (or `http://localhost` for local Supabase CLI). |
| `INVALID_CONFIG` key security block | A `service_role` or `sb_secret_*` key was placed in `VITE_SUPABASE_ANON_KEY`. Replace it with the public **anon** key from Supabase API settings. |
| `PERMISSION_DENIED` (code `42501`) on queries | Expected for protected tables until Structure 07 connects real Supabase Auth sessions (`auth.uid()`). Verify migrations `0002` and `0003` were applied. |

---

## 9. Future Authentication Integration (Structure 07)

- `profiles.id` references `auth.users(id) ON DELETE CASCADE`.
- `src/services/supabase/client.ts` will enable `persistSession`, `autoRefreshToken`, and Supabase Auth hooks in Structure 07, replacing `PlaceholderAuthService` and connecting `AuthContext` to real `auth.uid()` sessions.
- No passwords, fake OTP verification, or `localStorage` tokens are implemented in Structure 06.

---

## 10. Future Booking Integration (Structure 10)

- `bookings`, `parking_spaces`, `parking_availability`, `parking_blocked_dates`, and `parking_pricing` (`NUMERIC(10, 2)`, default `INR`) establish the normalized foundation.
- Structure 08 will connect live maps/geocoding (`search_nearby_listings`), Structure 09 will add marketplace search & availability evaluation, and Structure 10 will implement transactional reservation locking, payments, cancellations, and refunds.

---

## Available Scripts

- `npm run dev` — Start the development server on port 3000
- `npm run build` — Build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run typecheck` — Run TypeScript compiler checks (`tsc --noEmit`)
- `npm run lint` — Run TypeScript checks (`tsc --noEmit`)
