import { useState } from 'react';
import {
  ArrowRight,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Divider,
} from '@/src/components';
import { DRIVER_ROUTES } from '@/src/constants/routes';
import { bookingService } from '@/src/services';
import { useDriverState } from '@/src/pages/driver/context/DriverStateContext';
import type {
  BookingDurationMode,
  VehicleCategory,
} from '@/src/pages/driver/types/driver.types';
import {
  calculateEstimatedBookingPrice,
  formatCurrency,
} from '@/src/pages/driver/utils/parkingFilters';
import { cn } from '@/src/utils/cn';

export type PaymentMethodId =
  | 'upi'
  | 'credit_card'
  | 'debit_card'
  | 'net_banking'
  | 'wallet'
  | 'cash';

interface PaymentMethodOption {
  id: PaymentMethodId;
  title: string;
  subtitle: string;
  isOnline: boolean;
  requiresOwnerApproval: boolean;
  icon: typeof CreditCard;
}

interface PaymentNavigationState {
  entryDate?: string;
  entryTime?: string;
  durationHours?: number;
  durationMode?: BookingDurationMode;
  vehicleId?: string | null;
  vehicleLabel?: string;
  vehicleCategory?: VehicleCategory;
}

const PAYMENT_OPTIONS: readonly PaymentMethodOption[] = [
  {
    id: 'upi',
    title: 'UPI (GPay, PhonePe, Paytm)',
    subtitle: 'Instant UPI transfer preview with zero gateway surcharge',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: Wallet,
  },
  {
    id: 'credit_card',
    title: 'Credit Card',
    subtitle: 'Visa, Mastercard, RuPay & Amex supported (Preview)',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: CreditCard,
  },
  {
    id: 'debit_card',
    title: 'Debit Card',
    subtitle: 'Major domestic and international debit cards (Preview)',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: CreditCard,
  },
  {
    id: 'net_banking',
    title: 'Net Banking',
    subtitle: 'Bank transfer gateway selection preview',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: ShieldCheck,
  },
  {
    id: 'wallet',
    title: 'Digital Wallets',
    subtitle: 'Mobile wallet checkout preview',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: Wallet,
  },
  {
    id: 'cash',
    title: 'Cash on Arrival / Pay at Parking',
    subtitle:
      'Pay directly to the parking operator at entrance (Subject to host approval)',
    isOnline: false,
    requiresOwnerApproval: true,
    icon: Clock,
  },
];

function mapVehicleCategoryToDb(category: VehicleCategory): string {
  switch (category) {
    case 'two-wheeler':
      return 'two_wheeler';
    case 'suv':
      return 'suv';
    case 'commercial':
      return 'commercial';
    case 'car':
    default:
      return 'car';
  }
}

function mapDurationModeToDb(
  mode: BookingDurationMode
): 'hourly' | 'daily' | 'monthly' {
  if (mode === 'weekly') return 'daily';
  if (mode === 'custom') return 'hourly';
  return mode;
}

export function PaymentSelectionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as PaymentNavigationState | null) ?? null;

  const { authUser, isLiveBackend } = useAuth();
  const {
    parkingSpaces,
    liveConfirmedListings,
    defaultVehicle,
    searchCriteria,
    addDemoPreviewBooking,
  } = useDriverState();

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>('upi');
  const [upiIdInput, setUpiIdInput] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const space = parkingSpaces.find((item) => item.id === id);
  const liveListing = !space
    ? liveConfirmedListings.find((item) => item.listing_id === id) ?? null
    : null;

  if (!space && liveListing) {
    return (
      <Container maxWidth="md" className="space-y-4 py-12">
        <Alert variant="warning" title="Live Checkout Pending Backend Migrations">
          Live payment and atomic reservation RPCs for{' '}
          <strong>{liveListing.title}</strong> require database migrations and
          live payment gateway configuration before charges can be processed.
        </Alert>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/driver/parking/${liveListing.listing_id}`)}
        >
          Back to Listing Details
        </Button>
      </Container>
    );
  }

  if (!space) {
    return (
      <Container maxWidth="md" className="py-12">
        <Alert variant="warning" title="Parking Space Not Found">
          Unable to load booking details for this parking space. Return to
          search.
        </Alert>
        <div className="mt-4">
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(DRIVER_ROUTES.SEARCH)}
          >
            Return to Search
          </Button>
        </div>
      </Container>
    );
  }

  const entryDate = navState?.entryDate ?? searchCriteria.date;
  const entryTime = navState?.entryTime ?? searchCriteria.arrivalTime;
  const durationMode: BookingDurationMode = navState?.durationMode ?? 'hourly';
  const durationHours =
    typeof navState?.durationHours === 'number' && navState.durationHours > 0
      ? navState.durationHours
      : 2;
  const vehicleLabel =
    navState?.vehicleLabel ?? defaultVehicle?.label ?? 'Default Demo Vehicle';
  const vehicleCategory =
    navState?.vehicleCategory ?? defaultVehicle?.category ?? 'car';

  const priceEstimate = calculateEstimatedBookingPrice(
    space.hourlyRate,
    space.dailyCap,
    durationHours,
    durationMode,
    space.monthlyRate
  );
  const baseAmount = priceEstimate.subtotal;
  const serviceFee = priceEstimate.serviceEstimate;
  const taxAmount = Number(((baseAmount + serviceFee) * 0.18).toFixed(2));
  const totalPayable = Number((baseAmount + serviceFee + taxAmount).toFixed(2));

  const durationSummaryLabel =
    durationMode === 'monthly'
      ? '1 Month (Demo Pass)'
      : durationMode === 'weekly'
        ? '1 Week (Weekly Pass Preview)'
        : durationMode === 'daily'
          ? '24 hours (Daily Cap)'
          : durationMode === 'custom'
            ? `Custom (${durationHours} ${durationHours === 1 ? 'hour' : 'hours'})`
            : `${durationHours} ${durationHours === 1 ? 'hour' : 'hours'} (Hourly)`;

  const handleConfirmPayment = async () => {
    if (selectedMethod === 'upi' && !upiIdInput.trim()) {
      setPaymentError(
        'Please enter a valid UPI ID (e.g., username@okaxis) to preview UPI checkout.'
      );
      return;
    }
    setPaymentError(null);
    setIsProcessingPayment(true);

    try {
      // Demo sample listings use synthetic IDs (`demo-spot-*`) that are not UUIDs
      // in Supabase `parking_listings`; only attempt RPC if this is not a demo spot.
      if (isLiveBackend && authUser && !space.isDemoData) {
        const bookingRef = `SPT-${Math.floor(100000 + Math.random() * 900000)}`;
        const startDate = new Date(`${entryDate}T${entryTime}:00`);
        const validStart = Number.isNaN(startDate.getTime())
          ? new Date()
          : startDate;
        const startIso = validStart.toISOString();
        const endIso = new Date(
          validStart.getTime() + durationHours * 3600 * 1000
        ).toISOString();

        const res = await bookingService.createAtomicBooking({
          driverUserId: authUser.id,
          listingId: space.id,
          parkingSpaceId: null,
          vehicleId: navState?.vehicleId ?? null,
          startDatetime: startIso,
          endDatetime: endIso,
          vehicleCategory: mapVehicleCategoryToDb(vehicleCategory),
          durationMode: mapDurationModeToDb(durationMode),
          baseAmount,
          serviceFeeAmount: serviceFee,
          taxAmount,
          totalAmount: totalPayable,
          bookingReference: bookingRef,
        });

        if (!res.ok) {
          setPaymentError(res.error.message);
          setIsProcessingPayment(false);
          return;
        }
      }

      addDemoPreviewBooking({
        parkingId: space.id,
        parkingName: space.name,
        area: space.area,
        address: space.address,
        dateLabel: `${entryDate} (Demo Preview)`,
        timeRangeLabel:
          durationMode === 'monthly'
            ? 'Monthly Demo Pass'
            : `From ${entryTime} · ${durationHours}h`,
        durationLabel: durationSummaryLabel,
        durationHours,
        vehicleLabel,
        hourlyRate: space.hourlyRate,
        estimatedTotal: totalPayable,
      });

      setIsProcessingPayment(false);
      navigate(DRIVER_ROUTES.BOOKINGS);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Payment preview processing failed.';
      setPaymentError(message);
      setIsProcessingPayment(false);
    }
  };

  return (
    <Container maxWidth="lg" className="space-y-6 py-6 sm:py-8">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning" showIcon={false}>
            Checkout UI Preview
          </Badge>
          <Badge variant="info" showIcon={false}>
            Payment Gateway Not Connected
          </Badge>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
          Choose Your Mode of Payment
        </h1>
        <p className="text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
          Preview payment selection for {space.name}. No real charge or live
          gateway transaction is executed.
        </p>
      </header>

      <Alert variant="warning" title="Demo Checkout Preview Only">
        Confirming below records a local frontend booking preview entry in{' '}
        <strong>My Bookings</strong>. Live payment gateway processing is out of
        scope until backend migrations and payment webhooks are connected.
      </Alert>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-7">
          <Card
            header={
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Select Payment Option
              </h2>
            }
          >
            <div className="space-y-3">
              {PAYMENT_OPTIONS.map((option) => {
                const IconComponent = option.icon;
                const isSelected = selectedMethod === option.id;

                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedMethod(option.id);
                      setPaymentError(null);
                    }}
                    className={cn(
                      'flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
                      isSelected
                        ? 'border-[var(--spotza-emerald)] bg-[var(--spotza-mint)]/40 shadow-xs'
                        : 'border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] hover:border-[var(--spotza-emerald)]/50'
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        isSelected
                          ? 'bg-[var(--spotza-emerald)] text-[var(--spotza-deep-forest)]'
                          : 'bg-[var(--spotza-warm-white)] text-[var(--spotza-text-secondary)]'
                      )}
                    >
                      <IconComponent className="h-5 w-5" aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                          {option.title}
                        </p>
                        <Badge
                          variant={option.isOnline ? 'success' : 'default'}
                          showIcon={false}
                        >
                          {option.isOnline ? 'Online' : 'Pay at Parking'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
                        {option.subtitle}
                      </p>

                      {isSelected && option.id === 'upi' && (
                        <div
                          className="mt-3 space-y-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <label
                            htmlFor="upi-id-input"
                            className="block text-[11px] font-bold text-[var(--spotza-deep-forest)]"
                          >
                            Enter Sample UPI ID / VPA
                          </label>
                          <input
                            id="upi-id-input"
                            type="text"
                            placeholder="e.g. driver@okaxis"
                            value={upiIdInput}
                            onChange={(e) => setUpiIdInput(e.target.value)}
                            className="w-full rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-medium text-[var(--spotza-text-primary)] focus:border-[var(--spotza-emerald)] focus:outline-none"
                          />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {paymentError && (
            <Alert variant="error" title="Payment Validation Error">
              {paymentError}
            </Alert>
          )}

          <div className="flex items-center gap-2 text-xs text-[var(--spotza-text-secondary)]">
            <Lock
              className="h-4 w-4 shrink-0 text-[var(--spotza-emerald)]"
              aria-hidden="true"
            />
            <span>
              Checkout architecture preview — live payment tokens and charges
              remain disabled until gateway keys are configured on the server.
            </span>
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <Card
            header={
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Booking Summary (Demo Estimate)
              </h2>
            }
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                  {space.name}
                </h3>
                <p className="flex items-center gap-1.5 text-xs text-[var(--spotza-text-secondary)]">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0 text-[var(--spotza-emerald)]"
                    aria-hidden="true"
                  />
                  <span>{space.address}</span>
                </p>
              </div>

              <div className="space-y-1.5 rounded-xl bg-[var(--spotza-warm-white)] p-3 text-xs">
                <div className="flex justify-between gap-2 text-[var(--spotza-text-secondary)]">
                  <span>Vehicle</span>
                  <span className="font-semibold text-[var(--spotza-text-primary)]">
                    {vehicleLabel}
                  </span>
                </div>
                <div className="flex justify-between gap-2 text-[var(--spotza-text-secondary)]">
                  <span>Date &amp; Arrival</span>
                  <span className="font-semibold text-[var(--spotza-text-primary)]">
                    {entryDate} at {entryTime}
                  </span>
                </div>
                <div className="flex justify-between gap-2 text-[var(--spotza-text-secondary)]">
                  <span>Duration</span>
                  <span className="font-semibold text-[var(--spotza-text-primary)]">
                    {durationSummaryLabel}
                  </span>
                </div>
              </div>

              <Divider spacing="none" />

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[var(--spotza-text-secondary)]">
                  <span>Parking Base ({priceEstimate.rateLabel})</span>
                  <span className="font-semibold tabular-nums text-[var(--spotza-text-primary)]">
                    {formatCurrency(baseAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--spotza-text-secondary)]">
                  <span>Estimated Platform Fee (8%)</span>
                  <span className="font-semibold tabular-nums text-[var(--spotza-text-primary)]">
                    {formatCurrency(serviceFee)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--spotza-text-secondary)]">
                  <span>Estimated GST / Taxes (18%)</span>
                  <span className="font-semibold tabular-nums text-[var(--spotza-text-primary)]">
                    {formatCurrency(taxAmount)}
                  </span>
                </div>
                <Divider spacing="sm" />
                <div className="flex justify-between text-sm font-extrabold text-[var(--spotza-deep-forest)]">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">
                    {formatCurrency(totalPayable)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isProcessingPayment}
                  loadingText="Recording Preview..."
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={() => void handleConfirmPayment()}
                >
                  {selectedMethod === 'cash'
                    ? 'Confirm Cash Booking Preview'
                    : `Preview Checkout (${formatCurrency(totalPayable)})`}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => navigate(-1)}
                >
                  Modify Booking Details
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </Container>
  );
}
