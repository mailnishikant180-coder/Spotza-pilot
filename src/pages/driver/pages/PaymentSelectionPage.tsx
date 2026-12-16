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
import { useNavigate, useParams } from 'react-router-dom';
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
import { formatCurrency } from '@/src/pages/driver/utils/parkingFilters';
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

const PAYMENT_OPTIONS: readonly PaymentMethodOption[] = [
  {
    id: 'upi',
    title: 'UPI (GPay, PhonePe, Paytm)',
    subtitle: 'Instant secure UPI transfer with zero gateway surcharge',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: Wallet,
  },
  {
    id: 'credit_card',
    title: 'Credit Card',
    subtitle: 'Visa, Mastercard, RuPay & Amex supported securely',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: CreditCard,
  },
  {
    id: 'debit_card',
    title: 'Debit Card',
    subtitle: 'All major Indian and international debit cards',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: CreditCard,
  },
  {
    id: 'net_banking',
    title: 'Net Banking',
    subtitle: 'Direct debit from SBI, HDFC, ICICI, Axis and 50+ banks',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: ShieldCheck,
  },
  {
    id: 'wallet',
    title: 'Digital Wallets',
    subtitle: 'PayTM Wallet, Mobikwik, Amazon Pay',
    isOnline: true,
    requiresOwnerApproval: false,
    icon: Wallet,
  },
  {
    id: 'cash',
    title: 'Cash on Arrival / Pay at Parking',
    subtitle: 'Pay directly to the parking operator at entrance (Enabled by property owner)',
    isOnline: false,
    requiresOwnerApproval: true,
    icon: Clock,
  },
];

export function PaymentSelectionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { authUser, isLiveBackend } = useAuth();
  const { parkingSpaces, searchCriteria, addDemoPreviewBooking } = useDriverState();

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>('upi');
  const [upiIdInput, setUpiIdInput] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const space = parkingSpaces.find((item) => item.id === id);

  if (!space) {
    return (
      <Container maxWidth="md" className="py-12">
        <Alert variant="warning" title="Parking Space Not Found">
          Unable to load booking details for this parking space. Return to search.
        </Alert>
        <div className="mt-4">
          <Button variant="primary" size="sm" onClick={() => navigate(DRIVER_ROUTES.SEARCH)}>
            Return to Search
          </Button>
        </div>
      </Container>
    );
  }

  const hourlyRate = space.hourlyRate;
  const serviceFee = Number((hourlyRate * 0.08).toFixed(2));
  const taxAmount = Number(((hourlyRate + serviceFee) * 0.18).toFixed(2));
  const totalPayable = Number((hourlyRate + serviceFee + taxAmount).toFixed(2));

  const handleConfirmPayment = async () => {
    if (selectedMethod === 'upi' && !upiIdInput.trim()) {
      setPaymentError('Please enter a valid UPI ID (e.g., username@okaxis) to proceed with UPI.');
      return;
    }
    setPaymentError(null);
    setIsProcessingPayment(true);

    try {
      if (isLiveBackend && authUser) {
        const bookingRef = `SPT-${Math.floor(100000 + Math.random() * 900000)}`;
        const now = new Date();
        const startIso = now.toISOString();
        const endIso = new Date(now.getTime() + 2 * 3600 * 1000).toISOString();

        const res = await bookingService.createAtomicBooking({
          driverUserId: authUser.id,
          listingId: space.id,
          parkingSpaceId: null,
          vehicleId: null,
          startDatetime: startIso,
          endDatetime: endIso,
          vehicleCategory: 'car',
          durationMode: 'hourly',
          baseAmount: hourlyRate,
          serviceFeeAmount: serviceFee,
          taxAmount: taxAmount,
          totalAmount: totalPayable,
          bookingReference: bookingRef,
        });

        if (!res.ok) {
          setPaymentError(res.error.message);
          setIsProcessingPayment(false);
          return;
        }
      }

      // Add demo preview booking for local UI state sync
      addDemoPreviewBooking({
        parkingId: space.id,
        parkingName: space.name,
        area: space.area,
        address: space.address,
        dateLabel: searchCriteria.date,
        timeRangeLabel: `From ${searchCriteria.arrivalTime} · 2 hrs`,
        durationLabel: '2 hours',
        durationHours: 2,
        vehicleLabel: 'Default Demo Vehicle',
        hourlyRate: space.hourlyRate,
        estimatedTotal: totalPayable,
      });

      setIsProcessingPayment(false);
      navigate(DRIVER_ROUTES.BOOKINGS);
    } catch (err: any) {
      setPaymentError(err?.message || 'Payment processing failed.');
      setIsProcessingPayment(false);
    }
  };

  return (
    <Container maxWidth="lg" className="space-y-6 py-6 sm:py-8">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="success">SPOTZA Secure Checkout</Badge>
          <Badge variant="info" showIcon={false}>
            {isLiveBackend ? 'Live Supabase Gateway Ready' : 'Test Mode Active'}
          </Badge>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
          Choose Your Mode of Payment
        </h1>
        <p className="text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
          Select how you would like to complete your reservation for {space.name}.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Payment Methods Selection */}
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
                      <IconComponent className="h-5 w-5" />
                    </div>

                    <div className="flex-1 min-w-0">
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
                        <div className="mt-3 space-y-1.5" onClick={(e) => e.stopPropagation()}>
                          <label
                            htmlFor="upi-id-input"
                            className="block text-[11px] font-bold text-[var(--spotza-deep-forest)]"
                          >
                            Enter UPI ID / VPA
                          </label>
                          <input
                            id="upi-id-input"
                            type="text"
                            placeholder="e.g. 9876543210@paytm or username@oksbi"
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
            <Lock className="h-4 w-4 text-[var(--spotza-emerald)]" />
            <span>
              256-bit SSL encrypted transaction. Verified by SPOTZA secure payment gateway architecture.
            </span>
          </div>
        </div>

        {/* Booking & Price Summary Sidebar */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <Card
            header={
              <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                Booking Summary
              </h2>
            }
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--spotza-deep-forest)]">
                  {space.name}
                </h3>
                <p className="flex items-center gap-1.5 text-xs text-[var(--spotza-text-secondary)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
                  <span>{space.address}</span>
                </p>
              </div>

              <div className="rounded-xl bg-[var(--spotza-warm-white)] p-3 text-xs space-y-1.5">
                <div className="flex justify-between text-[var(--spotza-text-secondary)]">
                  <span>Date &amp; Arrival</span>
                  <span className="font-semibold text-[var(--spotza-text-primary)]">
                    {searchCriteria.date} at {searchCriteria.arrivalTime}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--spotza-text-secondary)]">
                  <span>Duration</span>
                  <span className="font-semibold text-[var(--spotza-text-primary)]">2 hours (Hourly)</span>
                </div>
              </div>

              <Divider spacing="none" />

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[var(--spotza-text-secondary)]">
                  <span>Parking Base (2 hrs)</span>
                  <span className="font-semibold tabular-nums text-[var(--spotza-text-primary)]">
                    {formatCurrency(hourlyRate)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--spotza-text-secondary)]">
                  <span>Service Fee (8%)</span>
                  <span className="font-semibold tabular-nums text-[var(--spotza-text-primary)]">
                    {formatCurrency(serviceFee)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--spotza-text-secondary)]">
                  <span>GST / Taxes (18%)</span>
                  <span className="font-semibold tabular-nums text-[var(--spotza-text-primary)]">
                    {formatCurrency(taxAmount)}
                  </span>
                </div>
                <Divider spacing="sm" />
                <div className="flex justify-between text-sm font-extrabold text-[var(--spotza-deep-forest)]">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatCurrency(totalPayable)}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  isLoading={isProcessingPayment}
                  loadingText="Processing Secure Payment..."
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  onClick={handleConfirmPayment}
                >
                  {selectedMethod === 'cash' ? 'Confirm Cash Booking' : `Pay ${formatCurrency(totalPayable)} Now`}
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
