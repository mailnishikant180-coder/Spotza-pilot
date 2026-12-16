# SPOTZA — Database Migration & Rollback Guide (`0001` – `0015`)

> **Important**: Never run migrations directly against a production database without first creating a full snapshot/backup and verifying on staging.

---

## 1. Pre-Migration Backup (Mandatory)

Using Supabase CLI or `pg_dump` before applying `0010`–`0015`:

```bash
# Example logical backup (replace connection string from your secure vault)
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --file="spotza_pre_0010_$(date +%Y%m%d_%H%M%S).dump"
```

In Supabase Dashboard: **Database → Backups → Create Manual Backup** (if available on plan).

---

## 2. Ordered Migration Execution Sequence

Existing migrations `0001`–`0009` must remain intact for databases where they have already run. Apply new migrations strictly in order:

```text
0001_initial_schema.sql
0002_rls_policies.sql
0003_storage_buckets_and_policies.sql
0004_auth_and_feature_flags.sql
0005_location_and_map_provider_config.sql
0006_booking_lifecycle_and_payments.sql
0007_payouts_and_cash_ledger.sql
0008_notifications_system.sql
0009_fixes_and_robust_booking.sql
0010_security_rls_and_schema_remediation.sql
0011_commission_pricing_and_secure_booking_rpc.sql
0012_payment_lifecycle_and_webhook_idempotency.sql
0013_ev_charging_architecture_and_discovery.sql
0014_remediation_parity_ev_and_webhook_guards.sql
0015_multiday_availability_validation.sql
```

Via Supabase CLI (staging first):

```bash
supabase link --project-ref <staging-project-ref>
supabase db push
```

---

## 3. Post-Migration Verification Queries

Run the following read-only verification checks in staging SQL Editor after applying `0010`–`0013`:

```sql
-- 1. Confirm RLS is enabled across all public tables
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Confirm bookings.vehicle_id is nullable and payment_status defaults to 'pending'
SELECT column_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'bookings'
  AND column_name IN ('vehicle_id', 'payment_status', 'booking_duration_mode', 'ev_charger_id');

-- 3. Confirm default provisional commission rule exists
SELECT rule_name, commission_percent, commission_payer, tax_percent, is_active
FROM public.commission_rules;

-- 4. Confirm SECURITY DEFINER functions pin search_path
SELECT proname, prosecdef, proconfig
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef = TRUE
ORDER BY proname;

-- 5. Confirm discovery view exposes facilities & EV columns without private street_address
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'public_parking_discovery'
ORDER BY ordinal_position;
```

---

## 4. Safe Rollback Procedures (Reverse Order: `0014` → `0010`)

Rollback scripts below revert the additive structures and RPCs cleanly without dropping core user/property/booking tables created in `0001`–`0009`.

### Rollback `0014` (Parity Guards, Payout Self-Verify Lock & EV Attachment RPC)

```sql
BEGIN;

DROP FUNCTION IF EXISTS public.attach_ev_charger_to_booking(UUID, UUID, NUMERIC);
DROP TRIGGER IF EXISTS trg_payout_accounts_prevent_self_verify ON public.payout_accounts;
DROP FUNCTION IF EXISTS public.prevent_non_admin_payout_account_verification();

-- Re-apply 0011 create_atomic_booking/cancel_user_booking/expire_stale_bookings_and_holds
-- and 0012 process_payment_webhook_event if rolling back past 0014.
COMMIT;
```

### Rollback `0013` (EV Charging & Discovery Upgrade)

```sql
BEGIN;

DROP FUNCTION IF EXISTS public.search_nearby_listings(DOUBLE PRECISION, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, INTEGER, BOOLEAN, BOOLEAN);
DROP VIEW IF EXISTS public.public_parking_discovery;

ALTER TABLE public.bookings
  DROP COLUMN IF EXISTS ev_charging_amount,
  DROP COLUMN IF EXISTS requires_ev_charging,
  DROP COLUMN IF EXISTS ev_charger_id;

DROP TABLE IF EXISTS public.ev_charging_sessions;
DROP TABLE IF EXISTS public.ev_charging_tariffs;
DROP TRIGGER IF EXISTS trg_ev_chargers_validate_space ON public.ev_chargers;
DROP FUNCTION IF EXISTS public.validate_ev_charger_space_listing();
DROP TABLE IF EXISTS public.ev_chargers;

-- Restore 0009 public_parking_discovery & 0002 search_nearby_listings if rolling back completely
COMMIT;
```

### Rollback `0012` (Payment Webhooks & Transactions)

```sql
BEGIN;

DROP FUNCTION IF EXISTS public.process_payment_webhook_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, CHAR, BOOLEAN, TEXT, JSONB);
DROP TABLE IF EXISTS public.payment_transactions;
DROP TABLE IF EXISTS public.payment_webhook_events;

COMMIT;
```

### Rollback `0011` (Commission Rules, Quotes & Hardened Booking RPCs)

```sql
BEGIN;

DROP FUNCTION IF EXISTS public.expire_stale_bookings_and_holds();
DROP FUNCTION IF EXISTS public.cancel_user_booking(UUID, TEXT);
DROP FUNCTION IF EXISTS public.create_atomic_booking(UUID, UUID, UUID, UUID, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC, TEXT);
DROP FUNCTION IF EXISTS public.calculate_booking_quote(UUID, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, NUMERIC);
DROP FUNCTION IF EXISTS public.get_peak_simultaneous_occupancy(UUID, TIMESTAMPTZ, TIMESTAMPTZ, UUID);

DROP TABLE IF EXISTS public.booking_financial_breakdowns;
DROP TABLE IF EXISTS public.operator_commission_agreements;
DROP TABLE IF EXISTS public.commission_rules;

COMMIT;
```

### Rollback `0010` (Indexes, Triggers & Policy Adjustments)

```sql
BEGIN;

DROP INDEX IF EXISTS public.idx_booking_holds_window_active;
DROP INDEX IF EXISTS public.idx_bookings_expires_at_pending;
DROP INDEX IF EXISTS public.idx_bookings_listing_active_overlap;
DROP INDEX IF EXISTS public.idx_bookings_space_active_overlap;

ALTER TABLE public.booking_holds DROP COLUMN IF EXISTS booking_id;

DROP TRIGGER IF EXISTS trg_parking_listings_owner_immutable ON public.parking_listings;
DROP TRIGGER IF EXISTS trg_parking_properties_owner_immutable ON public.parking_properties;
DROP FUNCTION IF EXISTS public.prevent_non_admin_owner_transfer();

-- Note: Only re-apply NOT NULL on bookings.vehicle_id if no NULL rows were inserted:
-- ALTER TABLE public.bookings ALTER COLUMN vehicle_id SET NOT NULL;

COMMIT;
```
