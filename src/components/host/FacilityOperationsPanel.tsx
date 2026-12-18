import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
} from '@/src/components';
import { formatCurrency as formatCurrencyStrict } from '@/src/pages/driver/utils/parkingFilters';
import {
  buildOccupancySummary,
  gateOperationsService,
  type AuthorizedFacilityBundle,
  type BookingRecord,
  type GateActionType,
  type ManualBypassReasonCategory,
} from '@/src/services';
import type { ManualBypassAuditRow } from '@/src/types/database';

const formatCurrency = (amount: number, currency?: string): string =>
  formatCurrencyStrict(amount, currency === 'USD' ? 'USD' : 'INR');

const BYPASS_REASON_OPTIONS: ReadonlyArray<{
  value: ManualBypassReasonCategory;
  label: string;
}> = [
  { value: 'otp_not_received', label: 'OTP Not Received by Driver' },
  { value: 'phone_unavailable', label: 'Driver Phone Switched Off / Unavailable' },
  { value: 'network_failure', label: 'Gate Cellular / Wi-Fi Outage' },
  { value: 'service_failure', label: 'OTP Gateway Delay' },
  { value: 'device_malfunction', label: 'Gate Scanner / Device Malfunction' },
  { value: 'other', label: 'Other (Written Explanation Required)' },
];

export interface FacilityOperationsPanelProps {
  bundles: readonly AuthorizedFacilityBundle[];
  bookings: readonly BookingRecord[];
  onBookingUpdated: () => Promise<void> | void;
  canManageBooking?: (listingId: string) => boolean;
}

export function FacilityOperationsPanel({
  bundles,
  bookings,
  onBookingUpdated,
  canManageBooking = () => true,
}: FacilityOperationsPanelProps) {
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [opFeedback, setOpFeedback] = useState<{
    variant: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const [bypassBooking, setBypassBooking] = useState<BookingRecord | null>(null);
  const [bypassVehicleReg, setBypassVehicleReg] = useState('');
  const [bypassCouponRef, setBypassCouponRef] = useState('');
  const [bypassReason, setBypassReason] =
    useState<ManualBypassReasonCategory>('otp_not_received');
  const [bypassNotes, setBypassNotes] = useState('');
  const [isSubmittingBypass, setIsSubmittingBypass] = useState(false);

  const [bypassAudits, setBypassAudits] = useState<
    readonly ManualBypassAuditRow[]
  >([]);

  const listingIds = useMemo(() => bundles.map((b) => b.listing.id), [bundles]);
  const titleByListingId = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of bundles) map.set(b.listing.id, b.listing.title);
    return map;
  }, [bundles]);

  const totalCapacity = useMemo(
    () => bundles.reduce((sum, b) => sum + b.listing.total_capacity, 0),
    [bundles]
  );

  const occupancy = useMemo(
    () =>
      buildOccupancySummary({
        totalCapacity: Math.max(1, totalCapacity),
        bookings,
      }),
    [bookings, totalCapacity]
  );

  const loadAudits = useCallback(async () => {
    if (listingIds.length === 0) {
      setBypassAudits([]);
      return;
    }
    const res = await gateOperationsService.listManualBypassAudits(listingIds);
    if (res.ok) {
      setBypassAudits(res.data);
    }
  }, [listingIds]);

  useEffect(() => {
    void loadAudits();
  }, [loadAudits]);

  const handleVerifyOtp = async (
    booking: BookingRecord,
    actionType: GateActionType
  ) => {
    const code = (otpInputs[booking.id] ?? '').trim();
    setBusyBookingId(booking.id);
    setOpFeedback(null);

    const res = await gateOperationsService.verifyGateOtp({
      bookingId: booking.id,
      actionType,
      otp: code,
    });

    setBusyBookingId(null);

    if (!res.ok) {
      setOpFeedback({ variant: 'error', message: res.error.message });
      return;
    }

    const extraInfo =
      actionType === 'exit' && res.data.extraTimeCharge > 0
        ? ` Overtime: ${res.data.chargeableOvertimeMinutes} min (${formatCurrency(
            res.data.extraTimeCharge,
            booking.currency
          )} at 1.10x post-grace).`
        : '';

    setOpFeedback({
      variant: 'success',
      message: `${
        actionType === 'entry' ? 'Entry verified (Active inside facility)' : 'Exit verified (Session completed)'
      } for ${booking.bookingReference}.${extraInfo}`,
    });
    setOtpInputs((prev) => ({ ...prev, [booking.id]: '' }));
    await onBookingUpdated();
  };

  const handleMarkCashCollected = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setOpFeedback(null);
    const res = await gateOperationsService.markCashPaymentCollected(booking.id);
    setBusyBookingId(null);
    if (!res.ok) {
      setOpFeedback({ variant: 'error', message: res.error.message });
      return;
    }
    setOpFeedback({
      variant: 'success',
      message: `Cash payment marked collected for ${booking.bookingReference}.`,
    });
    await onBookingUpdated();
  };

  const openBypassModal = (booking: BookingRecord) => {
    setBypassBooking(booking);
    setBypassCouponRef(booking.bookingReference);
    setBypassVehicleReg('');
    setBypassReason('otp_not_received');
    setBypassNotes('');
  };

  const handleSubmitBypass = async () => {
    if (!bypassBooking) return;
    const actionType: GateActionType =
      bypassBooking.bookingStatus === 'active' ? 'exit' : 'entry';

    setIsSubmittingBypass(true);
    setOpFeedback(null);

    const res = await gateOperationsService.performManualGateBypass({
      bookingId: bypassBooking.id,
      actionType,
      vehicleRegistration: bypassVehicleReg,
      couponReference: bypassCouponRef,
      reasonCategory: bypassReason,
      writtenExplanation: bypassNotes,
    });

    setIsSubmittingBypass(false);

    if (!res.ok) {
      setOpFeedback({ variant: 'error', message: res.error.message });
      return;
    }

    setBypassBooking(null);
    setOpFeedback({
      variant: 'info',
      message: `Audited manual ${actionType} bypass recorded (${res.data.auditId.slice(
        0,
        8
      )}). Flagged for partner & admin audit review.`,
    });
    await Promise.all([onBookingUpdated(), loadAudits()]);
  };

  const handleResolveAudit = async (auditId: string) => {
    const res = await gateOperationsService.reviewManualBypassAudit({
      auditId,
      investigationStatus: 'resolved',
      investigationNotes: 'Reviewed and cleared by facility operator.',
    });
    if (res.ok) {
      await loadAudits();
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4">
        <Card padding="md">
          <p className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
            Active Inside Facility
          </p>
          <p className="mt-1 text-xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {occupancy.activeInsideCount} / {occupancy.totalCapacity}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
            Confirmed Arrivals
          </p>
          <p className="mt-1 text-xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {occupancy.confirmedUpcomingCount}
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
            Available Bays Now
          </p>
          <p className="mt-1 text-xl font-extrabold tabular-nums text-[var(--spotza-emerald)]">
            {occupancy.availableNow} ({occupancy.occupancyPercent}% full)
          </p>
        </Card>
        <Card padding="md">
          <p className="text-xs font-semibold text-[var(--spotza-text-secondary)]">
            Flagged Bypass Audits
          </p>
          <p className="mt-1 text-xl font-extrabold tabular-nums text-amber-700">
            {bypassAudits.filter((a) => a.investigation_status === 'pending').length}
          </p>
        </Card>
      </div>

      {opFeedback && (
        <Alert
          variant={opFeedback.variant}
          title={
            opFeedback.variant === 'error'
              ? 'Gate Verification Notice'
              : 'Gate Operations Updated'
          }
        >
          {opFeedback.message}
        </Alert>
      )}

      {bookings.length === 0 ? (
        <EmptyState
          title="No bookings match the selected facility scope"
          description="Driver reservations will appear here for 4-digit gate OTP entry/exit verification and cash collection."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((booking) => {
            const allowManage = canManageBooking(booking.listingId);
            const canVerifyEntry =
              allowManage && booking.bookingStatus === 'confirmed';
            const canVerifyExit =
              allowManage && booking.bookingStatus === 'active';
            const needsCashCollection =
              allowManage &&
              (booking.cashPaymentStatus === 'cash_due' ||
                booking.paymentStatus === 'cash_pending');
            const isBusy = busyBookingId === booking.id;

            return (
              <Card
                key={booking.id}
                header={
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-[var(--spotza-text-secondary)]">
                        {booking.bookingReference}
                      </p>
                      <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                        {titleByListingId.get(booking.listingId) ?? 'Facility'}
                      </h3>
                    </div>
                    <Badge
                      variant={
                        booking.bookingStatus === 'confirmed' ||
                        booking.bookingStatus === 'active' ||
                        booking.bookingStatus === 'completed'
                          ? 'success'
                          : booking.bookingStatus === 'cancelled' ||
                              booking.bookingStatus === 'expired'
                            ? 'error'
                            : 'warning'
                      }
                    >
                      {booking.bookingStatus}
                    </Badge>
                  </div>
                }
              >
                <div className="space-y-3 text-xs text-[var(--spotza-text-secondary)]">
                  <p>
                    {new Date(booking.startDatetime).toLocaleString()} –{' '}
                    {new Date(booking.endDatetime).toLocaleString()}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Vehicle: <strong>{booking.vehicleCategory}</strong> · Payment:{' '}
                      <strong className="text-[var(--spotza-deep-forest)]">
                        {booking.paymentStatus}
                      </strong>
                    </span>
                    <span className="text-sm font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                      {formatCurrency(
                        booking.totalAmount + (booking.extraTimeCharge ?? 0),
                        booking.currency
                      )}
                    </span>
                  </div>

                  {(booking.extraTimeCharge ?? 0) > 0 && (
                    <p className="font-semibold text-amber-700">
                      Overtime ({booking.chargeableOvertimeMinutes}m post-grace at 1.10x):{' '}
                      {formatCurrency(booking.extraTimeCharge ?? 0, booking.currency)}
                    </p>
                  )}

                  {(canVerifyEntry || canVerifyExit) && (
                    <div className="space-y-2 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-3">
                      <div className="flex flex-wrap items-end gap-2">
                        <div className="min-w-[140px] flex-1">
                          <Input
                            label={
                              canVerifyEntry
                                ? '4-Digit Entry OTP'
                                : '4-Digit Exit OTP'
                            }
                            placeholder="1234"
                            maxLength={4}
                            value={otpInputs[booking.id] ?? ''}
                            onChange={(e) =>
                              setOtpInputs((prev) => ({
                                ...prev,
                                [booking.id]: e.target.value.replace(/\D/g, '').slice(0, 4),
                              }))
                            }
                          />
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          isLoading={isBusy}
                          leftIcon={<KeyRound className="h-3.5 w-3.5" />}
                          onClick={() =>
                            void handleVerifyOtp(
                              booking,
                              canVerifyEntry ? 'entry' : 'exit'
                            )
                          }
                        >
                          {canVerifyEntry ? 'Verify Entry' : 'Verify Exit'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                          onClick={() => openBypassModal(booking)}
                        >
                          Manual Bypass
                        </Button>
                      </div>
                      {booking.otpLockedUntil &&
                        Date.parse(booking.otpLockedUntil) > Date.now() && (
                          <p className="font-semibold text-red-700">
                            OTP verification locked after 5 failed attempts. Use audited
                            Manual Bypass if driver identity is verified.
                          </p>
                        )}
                    </div>
                  )}

                  {needsCashCollection && (
                    <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-3 py-2">
                      <span className="font-semibold text-amber-900">
                        Pay-at-Facility Cash Due
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={isBusy}
                        leftIcon={<Banknote className="h-3.5 w-3.5" />}
                        onClick={() => void handleMarkCashCollected(booking)}
                      >
                        Mark Cash Collected
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {bypassAudits.length > 0 && (
        <Card
          header={
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h3 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Manual Gate Bypass Audit Trail
                </h3>
              </div>
              <Badge variant="warning" showIcon={false}>
                Partner &amp; Admin Flagged
              </Badge>
            </div>
          }
        >
          <div className="space-y-2.5 text-xs">
            {bypassAudits.map((audit) => (
              <div
                key={audit.audit_id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] p-3"
              >
                <div>
                  <p className="font-bold text-[var(--spotza-deep-forest)]">
                    {audit.coupon_reference} · {audit.vehicle_registration} ({audit.action_type.toUpperCase()})
                  </p>
                  <p className="text-[var(--spotza-text-secondary)]">
                    Reason: {audit.reason_category.replace(/_/g, ' ')} · Verification:{' '}
                    {audit.automated_verification_result}
                    {audit.written_explanation ? ` · "${audit.written_explanation}"` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      audit.investigation_status === 'resolved'
                        ? 'success'
                        : 'warning'
                    }
                    showIcon={false}
                  >
                    {audit.investigation_status}
                  </Badge>
                  {audit.investigation_status === 'pending' && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() => void handleResolveAudit(audit.audit_id)}
                    >
                      Mark Resolved
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        isOpen={Boolean(bypassBooking)}
        onClose={() => setBypassBooking(null)}
        title="Audited Staff Manual Gate Bypass"
        description={
          bypassBooking
            ? `Manual ${
                bypassBooking.bookingStatus === 'active' ? 'Exit' : 'Entry'
              } override for ${bypassBooking.bookingReference}. Automatically flags Business Partner & Central Admin.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setBypassBooking(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSubmittingBypass}
              onClick={() => void handleSubmitBypass()}
            >
              Record Audited Bypass
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Booking Coupon / Reference *"
            value={bypassCouponRef}
            onChange={(e) => setBypassCouponRef(e.target.value)}
          />
          <Input
            label="Observed Vehicle Registration Plate *"
            placeholder="e.g. DL3CAF4812"
            value={bypassVehicleReg}
            onChange={(e) => setBypassVehicleReg(e.target.value)}
          />
          <Select
            label="Bypass Reason Category *"
            options={[...BYPASS_REASON_OPTIONS]}
            value={bypassReason}
            onChange={(e) =>
              setBypassReason(e.target.value as ManualBypassReasonCategory)
            }
          />
          <Input
            label={
              bypassReason === 'other'
                ? 'Written Explanation (Mandatory) *'
                : 'Operator Notes (Optional)'
            }
            placeholder="Describe gate condition or verification evidence"
            value={bypassNotes}
            onChange={(e) => setBypassNotes(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
