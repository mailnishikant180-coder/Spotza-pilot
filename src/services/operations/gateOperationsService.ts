import type {
  BookingFinancialBreakdownRow,
  ManualBypassAuditRow,
  RefundRequestRow,
} from '../../types/database';
import {
  createValidationError,
  failResult,
  mapSupabaseError,
  okResult,
  resolveConfiguredClient,
  type ServiceResult,
} from '../supabase/serviceUtils';

export type GateActionType = 'entry' | 'exit';

export type ManualBypassReasonCategory =
  | 'phone_unavailable'
  | 'otp_not_received'
  | 'network_failure'
  | 'service_failure'
  | 'device_malfunction'
  | 'other';

export interface OvertimeCalculationResult {
  totalOverstayMinutes: number;
  gracePeriodMinutes: number;
  chargeableOvertimeMinutes: number;
  hourlyBaseRate: number;
  overtimeMultiplier: number;
  extraTimeCharge: number;
}

export interface ConfirmPayAtFacilityResult {
  bookingStatus: string;
  paymentStatus: string;
  cashPaymentStatus: string;
  entryOtp: string;
  exitOtp: string;
}

export interface VerifyGateOtpResult {
  bookingStatus: string;
  chargeableOvertimeMinutes: number;
  extraTimeCharge: number;
  verifiedAt: string;
}

export interface ManualGateBypassResult {
  auditId: string;
  automatedVerificationResult: 'verified' | 'rejected' | 'requires_review';
  bookingStatus: string;
  extraTimeCharge: number;
}

export interface FacilityOccupancySummary {
  totalCapacity: number;
  confirmedUpcomingCount: number;
  activeInsideCount: number;
  completedCount: number;
  availableNow: number;
  occupancyPercent: number;
}

export interface PrintableReceiptData {
  receiptNumber: string;
  bookingReference: string;
  facilityTitle: string;
  vehicleCategory: string;
  startDatetime: string;
  endDatetime: string;
  bookingStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  baseAmount: number;
  evChargingAmount: number;
  serviceFeeAmount: number;
  taxAmount: number;
  extraTimeCharge: number;
  grandTotalAmount: number;
  currency: string;
  issuedAtIso: string;
}

export const OVERTIME_GRACE_PERIOD_MINUTES = 10;
export const OVERTIME_RATE_MULTIPLIER = 1.1;

export function validate4DigitOtpFormat(otp: string): boolean {
  return /^\d{4}$/.test(otp.trim());
}

/**
 * Computes overtime charges using SPOTZA's 10-minute grace period and 1.10x hourly overtime multiplier.
 */
export function calculateOvertimeBilling(params: {
  scheduledEndIso: string;
  actualExitIso: string;
  hourlyBaseRate: number;
}): OvertimeCalculationResult {
  const scheduledEndMs = Date.parse(params.scheduledEndIso);
  const actualExitMs = Date.parse(params.actualExitIso);
  const safeRate = Math.max(0, Number(params.hourlyBaseRate) || 0);

  if (!Number.isFinite(scheduledEndMs) || !Number.isFinite(actualExitMs)) {
    return {
      totalOverstayMinutes: 0,
      gracePeriodMinutes: OVERTIME_GRACE_PERIOD_MINUTES,
      chargeableOvertimeMinutes: 0,
      hourlyBaseRate: safeRate,
      overtimeMultiplier: OVERTIME_RATE_MULTIPLIER,
      extraTimeCharge: 0,
    };
  }

  const totalOverstayMinutes = Math.max(
    0,
    Math.floor((actualExitMs - scheduledEndMs) / 60_000)
  );
  const chargeableOvertimeMinutes =
    totalOverstayMinutes > OVERTIME_GRACE_PERIOD_MINUTES
      ? totalOverstayMinutes - OVERTIME_GRACE_PERIOD_MINUTES
      : 0;

  const rawCharge =
    chargeableOvertimeMinutes > 0
      ? ((safeRate * OVERTIME_RATE_MULTIPLIER) * chargeableOvertimeMinutes) / 60
      : 0;

  return {
    totalOverstayMinutes,
    gracePeriodMinutes: OVERTIME_GRACE_PERIOD_MINUTES,
    chargeableOvertimeMinutes,
    hourlyBaseRate: safeRate,
    overtimeMultiplier: OVERTIME_RATE_MULTIPLIER,
    extraTimeCharge: Math.round((rawCharge + Number.EPSILON) * 100) / 100,
  };
}

export function buildOccupancySummary(params: {
  totalCapacity: number;
  bookings: readonly { bookingStatus: string }[];
}): FacilityOccupancySummary {
  const cap = Math.max(1, Math.floor(params.totalCapacity || 1));
  let confirmedUpcomingCount = 0;
  let activeInsideCount = 0;
  let completedCount = 0;

  for (const b of params.bookings) {
    if (b.bookingStatus === 'confirmed') confirmedUpcomingCount += 1;
    else if (b.bookingStatus === 'active') activeInsideCount += 1;
    else if (b.bookingStatus === 'completed') completedCount += 1;
  }

  const occupied = Math.min(cap, activeInsideCount);
  const availableNow = Math.max(0, cap - occupied);
  const occupancyPercent = Math.min(100, Math.round((occupied / cap) * 100));

  return {
    totalCapacity: cap,
    confirmedUpcomingCount,
    activeInsideCount,
    completedCount,
    availableNow,
    occupancyPercent,
  };
}

export function buildPrintableReceipt(params: {
  bookingReference: string;
  facilityTitle: string;
  vehicleCategory: string;
  startDatetime: string;
  endDatetime: string;
  bookingStatus: string;
  paymentStatus: string;
  paymentMethod?: string;
  baseAmount: number;
  evChargingAmount?: number;
  serviceFeeAmount: number;
  taxAmount: number;
  totalAmount: number;
  extraTimeCharge?: number;
  currency?: string;
}): PrintableReceiptData {
  const extraTimeCharge = Math.round(((params.extraTimeCharge ?? 0) + Number.EPSILON) * 100) / 100;
  const grandTotalAmount =
    Math.round((params.totalAmount + extraTimeCharge + Number.EPSILON) * 100) / 100;

  return {
    receiptNumber: `RCPT-${params.bookingReference}`,
    bookingReference: params.bookingReference,
    facilityTitle: params.facilityTitle,
    vehicleCategory: params.vehicleCategory,
    startDatetime: params.startDatetime,
    endDatetime: params.endDatetime,
    bookingStatus: params.bookingStatus,
    paymentStatus: params.paymentStatus,
    paymentMethod: params.paymentMethod || 'online',
    baseAmount: params.baseAmount,
    evChargingAmount: params.evChargingAmount ?? 0,
    serviceFeeAmount: params.serviceFeeAmount,
    taxAmount: params.taxAmount,
    extraTimeCharge,
    grandTotalAmount,
    currency: (params.currency || 'INR').toUpperCase(),
    issuedAtIso: new Date().toISOString(),
  };
}

export interface GateOperationsPort {
  confirmPayAtFacility(bookingId: string): Promise<ServiceResult<ConfirmPayAtFacilityResult>>;
  verifyGateOtp(params: {
    bookingId: string;
    actionType: GateActionType;
    otp: string;
  }): Promise<ServiceResult<VerifyGateOtpResult>>;
  performManualGateBypass(params: {
    bookingId: string;
    actionType: GateActionType;
    vehicleRegistration: string;
    couponReference: string;
    reasonCategory: ManualBypassReasonCategory;
    writtenExplanation?: string;
  }): Promise<ServiceResult<ManualGateBypassResult>>;
  markCashPaymentCollected(
    bookingId: string
  ): Promise<ServiceResult<{ paymentStatus: string; cashPaymentStatus: string }>>;
  listManualBypassAudits(
    facilityIds?: readonly string[]
  ): Promise<ServiceResult<readonly ManualBypassAuditRow[]>>;
  reviewManualBypassAudit(params: {
    auditId: string;
    investigationStatus: 'investigated' | 'resolved';
    investigationNotes?: string;
  }): Promise<ServiceResult<ManualBypassAuditRow>>;
  requestBookingRefund(params: {
    bookingId: string;
    requestedAmount: number;
    cancellationReason: string;
  }): Promise<ServiceResult<RefundRequestRow>>;
  fetchBookingFinancialBreakdown(
    bookingId: string
  ): Promise<ServiceResult<BookingFinancialBreakdownRow | null>>;
}

export class SupabaseGateOperationsAdapter implements GateOperationsPort {
  async confirmPayAtFacility(
    bookingId: string
  ): Promise<ServiceResult<ConfirmPayAtFacilityResult>> {
    if (!bookingId.trim()) {
      return createValidationError('Booking ID is required.');
    }
    const resolved = resolveConfiguredClient<ConfirmPayAtFacilityResult>();
    if (!resolved.ready) return resolved.failure;

    const { data, error } = await resolved.client.rpc('confirm_pay_at_facility', {
      p_booking_id: bookingId,
    });

    if (error) {
      return mapSupabaseError(error, 'Failed to confirm pay-at-facility booking.');
    }

    const row = (data ?? [])[0];
    if (!row || !row.ok || !row.entry_otp || !row.exit_otp) {
      return failResult(
        row?.error_code === 'FORBIDDEN' ? 'PERMISSION_DENIED' : 'CONFLICT',
        row?.error_message || 'Unable to confirm pay-at-facility booking.',
        'supabase',
        row?.error_code ?? undefined
      );
    }

    return okResult({
      bookingStatus: row.booking_status ?? 'confirmed',
      paymentStatus: row.payment_status ?? 'cash_pending',
      cashPaymentStatus: row.cash_payment_status ?? 'cash_due',
      entryOtp: row.entry_otp,
      exitOtp: row.exit_otp,
    });
  }

  async verifyGateOtp(params: {
    bookingId: string;
    actionType: GateActionType;
    otp: string;
  }): Promise<ServiceResult<VerifyGateOtpResult>> {
    if (!params.bookingId.trim()) {
      return createValidationError('Booking ID is required.');
    }
    if (!validate4DigitOtpFormat(params.otp)) {
      return createValidationError('Gate OTP must be a 4-digit numeric code.');
    }

    const resolved = resolveConfiguredClient<VerifyGateOtpResult>();
    if (!resolved.ready) return resolved.failure;

    const { data, error } = await resolved.client.rpc('verify_gate_otp', {
      p_booking_id: params.bookingId,
      p_action_type: params.actionType,
      p_otp: params.otp.trim(),
    });

    if (error) {
      return mapSupabaseError(error, 'Gate OTP verification failed.');
    }

    const row = (data ?? [])[0];
    if (!row || !row.ok) {
      return failResult(
        row?.error_code === 'FORBIDDEN'
          ? 'PERMISSION_DENIED'
          : row?.error_code === 'OTP_LOCKED'
            ? 'CONFLICT'
            : 'VALIDATION_ERROR',
        row?.error_message || 'Invalid gate OTP.',
        'supabase',
        row?.error_code ?? undefined
      );
    }

    return okResult({
      bookingStatus:
        row.booking_status ?? (params.actionType === 'entry' ? 'active' : 'completed'),
      chargeableOvertimeMinutes: Number(row.chargeable_overtime_minutes ?? 0),
      extraTimeCharge: Number(row.extra_time_charge ?? 0),
      verifiedAt: row.verified_at ?? new Date().toISOString(),
    });
  }

  async performManualGateBypass(params: {
    bookingId: string;
    actionType: GateActionType;
    vehicleRegistration: string;
    couponReference: string;
    reasonCategory: ManualBypassReasonCategory;
    writtenExplanation?: string;
  }): Promise<ServiceResult<ManualGateBypassResult>> {
    if (!params.bookingId.trim()) {
      return createValidationError('Booking ID is required.');
    }
    if (!params.couponReference.trim() || !params.vehicleRegistration.trim()) {
      return createValidationError(
        'Vehicle registration and booking coupon reference are both required for manual bypass.'
      );
    }
    if (
      params.reasonCategory === 'other' &&
      (params.writtenExplanation?.trim().length ?? 0) < 5
    ) {
      return createValidationError(
        'Written explanation (minimum 5 characters) is mandatory when reason is other.'
      );
    }

    const resolved = resolveConfiguredClient<ManualGateBypassResult>();
    if (!resolved.ready) return resolved.failure;

    const { data, error } = await resolved.client.rpc('perform_manual_gate_bypass', {
      p_booking_id: params.bookingId,
      p_action_type: params.actionType,
      p_vehicle_registration: params.vehicleRegistration.trim(),
      p_coupon_reference: params.couponReference.trim(),
      p_reason_category: params.reasonCategory,
      p_written_explanation: params.writtenExplanation?.trim() || null,
    });

    if (error) {
      return mapSupabaseError(error, 'Manual gate bypass execution failed.');
    }

    const row = (data ?? [])[0];
    if (!row || !row.ok || !row.audit_id) {
      return failResult(
        row?.error_code === 'FORBIDDEN' ? 'PERMISSION_DENIED' : 'VALIDATION_ERROR',
        row?.error_message || 'Manual bypass verification rejected.',
        'supabase',
        row?.error_code ?? undefined
      );
    }

    return okResult({
      auditId: row.audit_id,
      automatedVerificationResult:
        (row.automated_verification_result as ManualGateBypassResult['automatedVerificationResult']) ||
        'verified',
      bookingStatus:
        row.booking_status ?? (params.actionType === 'entry' ? 'active' : 'completed'),
      extraTimeCharge: Number(row.extra_time_charge ?? 0),
    });
  }

  async markCashPaymentCollected(
    bookingId: string
  ): Promise<ServiceResult<{ paymentStatus: string; cashPaymentStatus: string }>> {
    if (!bookingId.trim()) {
      return createValidationError('Booking ID is required.');
    }
    const resolved = resolveConfiguredClient<{
      paymentStatus: string;
      cashPaymentStatus: string;
    }>();
    if (!resolved.ready) return resolved.failure;

    const { data, error } = await resolved.client.rpc('mark_cash_payment_collected', {
      p_booking_id: bookingId,
    });

    if (error) {
      return mapSupabaseError(error, 'Failed to record cash payment collection.');
    }

    const row = (data ?? [])[0];
    if (!row || !row.ok) {
      return failResult(
        row?.error_code === 'FORBIDDEN' ? 'PERMISSION_DENIED' : 'CONFLICT',
        row?.error_message || 'Unable to settle cash ledger.',
        'supabase',
        row?.error_code ?? undefined
      );
    }

    return okResult({
      paymentStatus: row.payment_status ?? 'cash_collected',
      cashPaymentStatus: row.cash_payment_status ?? 'paid_cash',
    });
  }

  async listManualBypassAudits(
    facilityIds?: readonly string[]
  ): Promise<ServiceResult<readonly ManualBypassAuditRow[]>> {
    const resolved = resolveConfiguredClient<readonly ManualBypassAuditRow[]>();
    if (!resolved.ready) return resolved.failure;

    let query = resolved.client
      .from('manual_bypass_audits')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (facilityIds && facilityIds.length > 0) {
      query = query.in('facility_id', [...facilityIds]);
    }

    const { data, error } = await query;
    if (error) {
      return mapSupabaseError(error, 'Failed to fetch manual bypass audit log.');
    }

    return okResult(data ?? []);
  }

  async reviewManualBypassAudit(params: {
    auditId: string;
    investigationStatus: 'investigated' | 'resolved';
    investigationNotes?: string;
  }): Promise<ServiceResult<ManualBypassAuditRow>> {
    const resolved = resolveConfiguredClient<ManualBypassAuditRow>();
    if (!resolved.ready) return resolved.failure;

    const { data, error } = await resolved.client
      .from('manual_bypass_audits')
      .update({
        investigation_status: params.investigationStatus,
        investigation_notes: params.investigationNotes?.trim() || null,
      })
      .eq('audit_id', params.auditId)
      .select('*')
      .single();

    if (error) {
      return mapSupabaseError(error, 'Failed to update bypass investigation status.');
    }

    return okResult(data);
  }

  async requestBookingRefund(params: {
    bookingId: string;
    requestedAmount: number;
    cancellationReason: string;
  }): Promise<ServiceResult<RefundRequestRow>> {
    if (!params.bookingId.trim()) {
      return createValidationError('Booking ID is required.');
    }
    if (params.requestedAmount <= 0) {
      return createValidationError('Refund amount must be positive.');
    }
    if (params.cancellationReason.trim().length < 5) {
      return createValidationError('Please provide a brief reason for your refund request.');
    }

    const resolved = resolveConfiguredClient<RefundRequestRow>();
    if (!resolved.ready) return resolved.failure;

    const {
      data: { user },
      error: authError,
    } = await resolved.client.auth.getUser();

    if (authError || !user) {
      return failResult('AUTHENTICATION_REQUIRED', 'Sign in required.', 'supabase');
    }

    const { data, error } = await resolved.client
      .from('refund_requests')
      .insert({
        booking_id: params.bookingId,
        user_id: user.id,
        requested_amount: Math.round((params.requestedAmount + Number.EPSILON) * 100) / 100,
        cancellation_reason: params.cancellationReason.trim(),
        refund_status: 'refund_requested',
      })
      .select('*')
      .single();

    if (error) {
      return mapSupabaseError(error, 'Failed to submit refund request.');
    }

    return okResult(data);
  }

  async fetchBookingFinancialBreakdown(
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
      return mapSupabaseError(error, 'Failed to fetch booking financial breakdown.');
    }

    return okResult(data ?? null);
  }
}

export const gateOperationsService: GateOperationsPort =
  new SupabaseGateOperationsAdapter();

export async function issueDriverGateOtpsViaServer(params: {
  bookingId: string;
  accessToken: string;
  reissue?: boolean;
}): Promise<
  ServiceResult<{
    bookingId: string;
    entryOtp: string | null;
    exitOtp: string;
    entryExpiresAt: string;
    exitExpiresAt: string;
    qrEntryToken: string | null;
    qrExitToken: string;
  }>
> {
  if (!params.bookingId.trim() || !params.accessToken.trim()) {
    return createValidationError('Booking ID and authenticated session token are required.');
  }
  const endpoint = params.reissue ? '/api/gate/otp/reissue' : '/api/gate/otp/issue';
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.accessToken}`,
      },
      body: JSON.stringify({ bookingId: params.bookingId }),
    });
    const json = (await resp.json()) as {
      ok: boolean;
      data?: {
        bookingId: string;
        entryOtp: string | null;
        exitOtp: string;
        entryExpiresAt: string;
        exitExpiresAt: string;
        qrEntryToken: string | null;
        qrExitToken: string;
      };
      error?: { code?: string; message?: string };
    };
    if (!resp.ok || !json.ok || !json.data) {
      return failResult(
        resp.status === 403 ? 'PERMISSION_DENIED' : 'CONFLICT',
        json.error?.message || 'Unable to issue gate OTPs.',
        'supabase',
        json.error?.code
      );
    }
    return okResult(json.data);
  } catch {
    return failResult('UNKNOWN_ERROR', 'Unable to reach gate OTP service.', 'supabase');
  }
}

export async function verifyGateOtpViaServer(params: {
  bookingId: string;
  actionType: GateActionType;
  otp: string;
  accessToken: string;
}): Promise<ServiceResult<VerifyGateOtpResult>> {
  if (!validate4DigitOtpFormat(params.otp)) {
    return createValidationError('Gate OTP must be a 4-digit numeric code.');
  }
  try {
    const resp = await fetch('/api/gate/otp/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.accessToken}`,
      },
      body: JSON.stringify({
        bookingId: params.bookingId,
        actionType: params.actionType,
        otp: params.otp.trim(),
      }),
    });
    const json = (await resp.json()) as {
      ok: boolean;
      data?: VerifyGateOtpResult;
      error?: { code?: string; message?: string };
    };
    if (!resp.ok || !json.ok || !json.data) {
      return failResult(
        resp.status === 403 ? 'PERMISSION_DENIED' : resp.status === 423 ? 'CONFLICT' : 'VALIDATION_ERROR',
        json.error?.message || 'Gate OTP verification failed.',
        'supabase',
        json.error?.code
      );
    }
    return okResult(json.data);
  } catch {
    return failResult('UNKNOWN_ERROR', 'Unable to reach gate verification service.', 'supabase');
  }
}
