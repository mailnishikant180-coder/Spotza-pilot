# SPOTZA Database Schema Reference (Migrations `0001` – `0014`)

Normalized PostgreSQL 15+ schema with PostGIS, Row Level Security, payment idempotency, configurable commission accounting, and integrated EV charging support across `supabase/migrations/0001_*.sql` through `0014_*.sql`.

---

## Entity-Relationship Overview

```text
auth.users (Supabase Auth)
  └── 1:1 ──> profiles
                ├── 1:N ──> user_roles (driver | individual_owner | business_partner | admin)
                ├── 1:N ──> vehicles (two_wheeler | car | suv | commercial)
                ├── 1:N ──> notification_preferences & notifications
                ├── 1:N ──> payout_accounts ──> payout_requests
                ├── 1:N ──> operator_commission_agreements
                ├── 1:N ──> business_profiles
                │             └── 1:N (optional) ──> parking_properties
                ├── 1:N ──> parking_properties ──────┘
                │             └── 1:N ──> parking_listings
                │                           ├── 1:N ──> parking_spaces
                │                           ├── 1:N ──> parking_facilities
                │                           ├── 1:N ──> parking_pricing (hourly|daily|weekly|monthly)
                │                           ├── 1:N ──> parking_images
                │                           ├── 1:N ──> parking_availability (day_of_week 0..6)
                │                           ├── 1:N ──> parking_blocked_dates
                │                           ├── 1:N ──> ev_chargers ──> ev_charging_tariffs
                │                           ├── 1:N ──> booking_holds (optional booking_id link)
                │                           ├── 1:N <── saved_parking <── N:1 profiles
                │                           └── 1:N <── bookings (ON DELETE RESTRICT, vehicle_id NULLABLE)
                │                                         ├── 1:1 ──> booking_financial_breakdowns
                │                                         ├── 1:N ──> payments ──> payment_transactions
                │                                         ├── 1:N ──> refunds
                │                                         ├── 1:1 ──> cash_collection_ledger
                │                                         └── 1:N ──> ev_charging_sessions
                └── 1:N ──> platform_settings & feature_flags

payment_webhook_events (UNIQUE(provider, event_id); service_role write / admin select)
commission_rules (city/locality/facility/vehicle/listing priority rules; admin write)
business_enquiries (standalone write-only public intake; admin-only reads)
```

---

## Core & Remediated Tables Summary

| Table | Introduced | Key Columns / Constraints | RLS & Mutation Summary |
| --- | --- | --- | --- |
| `profiles`, `user_roles`, `vehicles`, `business_profiles` | `0001`, `0004` | `id -> auth.users(id)`, `UNIQUE(user_id, role)` | Self-access or `admin`; `'admin'` role escalation blocked |
| `parking_properties`, `parking_listings` | `0001`, `0010` | `owner_user_id` immutable via `prevent_non_admin_owner_transfer` trigger | Owners manage own properties/listings; `business_profile_id` ownership verified on update (`0010`) |
| `parking_spaces` | `0001`, `0010` | `UNIQUE(listing_id, space_identifier)` | Non-inactive bays on active listings readable publicly; owner/admin writes |
| `parking_facilities`, `parking_pricing`, `parking_images`, `parking_availability`, `parking_blocked_dates`, `saved_parking` | `0001`, `0010` | `pricing_unit` supports `hourly`, `daily`, `weekly`, `monthly` (`0010`) | Active listing items readable publicly; `blocked_dates` owner/admin only |
| `booking_holds` | `0006`, `0010` | `listing_id`, nullable `parking_space_id`, optional `booking_id`, `expires_at` | **Direct client INSERT dropped (`0010`)**; managed via server-side reservation/expiry workflows |
| `bookings` | `0001`, `0006`, `0010`, `0011`, `0013` | `vehicle_id` **nullable** (`0010`), `booking_duration_mode` (`hourly`/`daily`/`weekly`/`monthly`/`custom`), `ev_charger_id`, `requires_ev_charging`, `ev_charging_amount` | Created exclusively via hardened `create_atomic_booking` (`0011`); read by driver, listing owner, or admin |
| `payments`, `refunds` | `0006`, `0010` | `gateway_provider` (`provider_pending`, `razorpay`, `stripe`, `custom_partner`, `demo_test_gateway`) | Read by driver/admin; mutated strictly by trusted server webhook/backend RPCs |
| `payment_webhook_events`, `payment_transactions` | `0012` | `UNIQUE(provider, event_id)`, `payload_sha256`, `signature_verified`, append-only audit log | `payment_webhook_events` admin select only; `payment_transactions` driver/owner/admin select; writes `service_role` only |
| `commission_rules`, `operator_commission_agreements`, `booking_financial_breakdowns` | `0011` | `commission_payer` (`driver`/`owner`/`split`/`unassigned_config`), `settlement_model` (`platform_managed`/`partner_gateway_direct`/`hybrid_split`) | Active rules selectable by `authenticated`; rules/agreements mutated by `admin` only; breakdowns immutable |
| `payout_accounts`, `payout_requests`, `cash_collection_ledger` | `0007`, `0010` | `payout_requests` insert strictly enforces `payout_status = 'requested'` and owned `payout_account_id` (`0010`) | `cash_collection_ledger` direct mutation restricted to `admin` (`0010`) |
| `notifications`, `notification_preferences` | `0008`, `0010` | Fixed invalid `0008` `FOR INSERT ... USING` policy -> `WITH CHECK (public.is_admin())` (`0010`) | Users manage own preferences/read flags; admin-only direct insert |
| `ev_chargers`, `ev_charging_tariffs`, `ev_charging_sessions` | `0013` | `charger_type` (`ac`/`dc`), `connector_type`, `operational_status`, `availability_status`, `hardware_integration_status` (`unconnected_manual` default) | Active listing chargers/tariffs publicly readable; sessions readable by booking driver/owner/admin |

---

## Key Database Functions & Views

- `public.public_parking_discovery` (`0013`): Projects active `parking_listings` + non-sensitive `parking_properties` fields (omitting `street_address`, `building_name`, `pincode`, owner contact PII), plus aggregated `facilities`, `has_ev_charging`, `ev_charger_count`, `available_ev_charger_count`, `max_ev_power_kw`, `ev_connector_types`, `hourly_base_rate`, `daily_base_rate`, and `currency`.
- `public.search_nearby_listings(...)` (`0013`): PostGIS spatial radius filter (`ST_DWithin` / `ST_Distance`) with optional `require_ev_charging` and `require_available_ev_charger` filters.
- `public.get_peak_simultaneous_occupancy(...)` (`0011`): Sweep-line event calculation (`-1` departures processed before `+1` arrivals) combining active bookings and unexpired holds across both assigned bays and pooled capacity.
- `public.calculate_booking_quote(...)` (`0011`): Authoritative `NUMERIC(10, 2)` server-side quote engine resolving listing pricing, demand multiplier, discounts, commission rules, operator settlement agreements, and GST/taxes.
- `public.create_atomic_booking(...)` (`0011`, `0014`): `SECURITY DEFINER` RPC pinning `search_path = pg_catalog, public`, deriving caller identity strictly from `auth.uid()`, ignoring client-supplied monetary totals, validating space/vehicle ownership & vehicle category parity (`SPACE_VEHICLE_MISMATCH`), schedules, blocked dates, and peak simultaneous occupancy, and inserting `awaiting_payment` / `pending` records.
- `public.attach_ev_charger_to_booking(...)` (`0014`): `SECURITY DEFINER` RPC reserving an operational listing EV charger without overlapping sessions and recalculating the authoritative server-side quote & pending payment amount.
- `public.cancel_user_booking(...)` & `public.expire_stale_bookings_and_holds()` (`0011`, `0014`): Atomic booking cancellation/expiration synchronized with `payments`, `booking_holds`, and `ev_charging_sessions`.
- `public.process_payment_webhook_event(...)` (`0012`, `0014`): `service_role`-only atomic webhook verification, replay deduplication, amount/currency validation, inactive-booking guard (`BOOKING_NOT_ACTIVE`), and payment/booking/hold state transition processor.
