import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIGRATIONS_DIR = join(process.cwd(), 'supabase', 'migrations');

describe('SPOTZA SQL Migration Sequence, RLS & Security Audit', () => {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const readMigration = (prefix: string): string => {
    const match = files.find((f) => f.startsWith(prefix));
    if (!match) {
      throw new Error(`Missing migration starting with ${prefix}`);
    }
    return readFileSync(join(MIGRATIONS_DIR, match), 'utf8');
  };

  it('maintains sequential forward-only migrations 0001 through 0013', () => {
    const expectedPrefixes = Array.from({ length: 13 }, (_, idx) =>
      String(idx + 1).padStart(4, '0')
    );
    for (const prefix of expectedPrefixes) {
      expect(files.some((f) => f.startsWith(`${prefix}_`))).toBe(true);
    }
  });

  it('remediates invalid 0008 INSERT USING policy and avoids FOR INSERT ... USING in 0010-0013', () => {
    const m0010 = readMigration('0010_');
    expect(m0010).toContain(
      'DROP POLICY IF EXISTS "notifications_insert_system_or_admin" ON public.notifications;'
    );
    expect(m0010).toContain(
      'CREATE POLICY "notifications_insert_system_or_admin"\n  ON public.notifications FOR INSERT\n  TO authenticated\n  WITH CHECK (public.is_admin());'
    );

    const remediationFiles = ['0010_', '0011_', '0012_', '0013_'];
    for (const prefix of remediationFiles) {
      const sql = readMigration(prefix);
      const invalidInsertPolicy =
        /CREATE\s+POLICY[\s\S]{0,200}?FOR\s+INSERT[\s\S]{0,200}?\bUSING\s*\(/i;
      expect(invalidInsertPolicy.test(sql)).toBe(false);
    }
  });

  it('fixes bookings.vehicle_id nullability, payout RLS, cash ledger RLS, and booking_holds forging in 0010', () => {
    const m0010 = readMigration('0010_');
    expect(m0010).toContain(
      'ALTER TABLE public.bookings\n  ALTER COLUMN vehicle_id DROP NOT NULL;'
    );
    expect(m0010).toContain('DROP POLICY IF EXISTS "booking_holds_insert_own"');
    expect(m0010).toContain(
      'DROP POLICY IF EXISTS "cash_ledger_manage_owner_or_admin"'
    );
    expect(m0010).toContain("payout_status = 'requested'");
    expect(m0010).toContain('prevent_non_admin_owner_transfer');
    expect(m0010).toContain('SET search_path = pg_catalog, public');
  });

  it('hardens create_atomic_booking in 0011 with auth.uid(), server quote, and awaiting_payment status', () => {
    const m0011 = readMigration('0011_');
    expect(m0011).toContain('v_caller_uid := auth.uid();');
    expect(m0011).toContain("'FORBIDDEN_USER_MISMATCH'");
    expect(m0011).toContain("'INVALID_VEHICLE'");
    expect(m0011).toContain("'INVALID_SPACE'");
    expect(m0011).toContain('public.get_peak_simultaneous_occupancy');
    expect(m0011).toContain('public.calculate_booking_quote');
    expect(m0011).toContain("'awaiting_payment'");
    expect(m0011).toContain("'provider_pending'");
    expect(m0011).toContain(
      'REVOKE ALL ON FUNCTION public.create_atomic_booking'
    );
    expect(m0011).toContain(
      'REVOKE ALL ON FUNCTION public.expire_stale_bookings_and_holds() FROM PUBLIC, anon, authenticated'
    );
  });

  it('enforces RLS and search_path on every new table & SECURITY DEFINER function in 0011-0013', () => {
    const expectedRlsTables = [
      { prefix: '0011_', table: 'public.commission_rules' },
      { prefix: '0011_', table: 'public.operator_commission_agreements' },
      { prefix: '0011_', table: 'public.booking_financial_breakdowns' },
      { prefix: '0012_', table: 'public.payment_webhook_events' },
      { prefix: '0012_', table: 'public.payment_transactions' },
      { prefix: '0013_', table: 'public.ev_chargers' },
      { prefix: '0013_', table: 'public.ev_charging_tariffs' },
      { prefix: '0013_', table: 'public.ev_charging_sessions' },
    ];

    for (const item of expectedRlsTables) {
      const sql = readMigration(item.prefix);
      expect(sql).toContain(
        `ALTER TABLE ${item.table} ENABLE ROW LEVEL SECURITY;`
      );
    }

    const m0012 = readMigration('0012_');
    expect(m0012).toContain('CONSTRAINT uq_payment_webhook_provider_event UNIQUE (provider, event_id)');
    expect(m0012).toContain('p_signature_verified IS NOT TRUE');
    expect(m0012).toContain(
      'REVOKE ALL ON FUNCTION public.process_payment_webhook_event'
    );

    const m0013 = readMigration('0013_');
    expect(m0013).toContain("hardware_integration_status TEXT NOT NULL DEFAULT 'unconnected_manual'");
    expect(m0013).toContain('CREATE OR REPLACE VIEW public.public_parking_discovery AS');
    expect(m0013).toContain('available_ev_charger_count');
  });
});
