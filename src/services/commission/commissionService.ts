import type {
  BookingFinancialBreakdownRow,
  CommissionRuleRow,
  OperatorCommissionAgreementRow,
  PayoutAccountRow,
  PayoutRequestRow,
} from '@/src/types/database';
import {
  createValidationError,
  failResult,
  mapSupabaseError,
  okResult,
  resolveConfiguredClient,
  type ServiceResult,
} from '../supabase/serviceUtils';

export interface PayoutRequestDraft {
  payoutAccountId: string;
  businessProfileId?: string | null;
  requestedAmount: number;
  currency?: string;
  referenceId?: string;
}

export function buildPayoutRequestInsertPayload(
  userId: string,
  draft: PayoutRequestDraft
) {
  const cleanAmount = Math.round(draft.requestedAmount * 100) / 100;
  const fallbackRef = `PAYOUT-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  return {
    user_id: userId,
    business_profile_id: draft.businessProfileId ?? null,
    payout_account_id: draft.payoutAccountId,
    reference_id: draft.referenceId?.trim() || fallbackRef,
    amount: cleanAmount,
    currency: (draft.currency || 'INR').toUpperCase(),
    payout_status: 'requested' as const,
    failure_reason: null,
    completed_at: null,
  };
}

export async function getActiveCommissionRules(): Promise<
  ServiceResult<readonly CommissionRuleRow[]>
> {
  const resolved = resolveConfiguredClient<readonly CommissionRuleRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('commission_rules')
    .select('*')
    .eq('is_active', true)
    .order('priority', { ascending: true });

  if (error) {
    return mapSupabaseError(error, 'Failed to load commission rules.');
  }

  return okResult(data ?? []);
}

export async function getOperatorCommissionAgreements(): Promise<
  ServiceResult<readonly OperatorCommissionAgreementRow[]>
> {
  const resolved =
    resolveConfiguredClient<readonly OperatorCommissionAgreementRow[]>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('operator_commission_agreements')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    return mapSupabaseError(
      error,
      'Failed to load operator commission agreements.'
    );
  }

  return okResult(data ?? []);
}

export async function getBookingFinancialBreakdown(
  bookingId: string
): Promise<ServiceResult<BookingFinancialBreakdownRow | null>> {
  if (!bookingId.trim()) {
    return createValidationError('Booking ID is required.');
  }

  const resolved = resolveConfiguredClient<BookingFinancialBreakdownRow | null>();
  if (!resolved.ready) return resolved.failure;

  const { data, error } = await resolved.client
    .from('booking_financial_breakdowns')
    .select('*')
    .eq('booking_id', bookingId)
    .maybeSingle();

  if (error) {
    return mapSupabaseError(
      error,
      'Failed to load booking financial breakdown.'
    );
  }

  return okResult(data);
}

export async function getOwnerPayoutAccounts(): Promise<
  ServiceResult<readonly PayoutAccountRow[]>
> {
  const resolved = resolveConfiguredClient<readonly PayoutAccountRow[]>();
  if (!resolved.ready) return resolved.failure;

  const {
    data: { user },
  } = await resolved.client.auth.getUser();

  if (!user) {
    return failResult('AUTHENTICATION_REQUIRED', 'Sign in is required.', 'supabase');
  }

  const { data, error } = await resolved.client
    .from('payout_accounts')
    .select('*')
    .eq('user_id', user.id)
    .order('is_default', { ascending: false });

  if (error) {
    return mapSupabaseError(error, 'Failed to load payout accounts.');
  }

  return okResult(data ?? []);
}

/**
 * Submits a payout request strictly in `requested` state using the signed-in
 * user's own session ID (enforced identically by RLS policy in migration 0010).
 */
export async function submitOwnerPayoutRequest(
  draft: PayoutRequestDraft
): Promise<ServiceResult<PayoutRequestRow>> {
  if (!draft.payoutAccountId.trim()) {
    return createValidationError('A verified payout account ID is required.');
  }
  if (!Number.isFinite(draft.requestedAmount) || draft.requestedAmount <= 0) {
    return createValidationError('Requested payout amount must be positive.');
  }

  const resolved = resolveConfiguredClient<PayoutRequestRow>();
  if (!resolved.ready) return resolved.failure;

  const {
    data: { user },
  } = await resolved.client.auth.getUser();

  if (!user) {
    return failResult('AUTHENTICATION_REQUIRED', 'Sign in is required.', 'supabase');
  }

  const insertPayload = buildPayoutRequestInsertPayload(user.id, draft);

  const { data, error } = await resolved.client
    .from('payout_requests')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error) {
    return mapSupabaseError(error, 'Failed to submit payout request.');
  }

  return okResult(data);
}
