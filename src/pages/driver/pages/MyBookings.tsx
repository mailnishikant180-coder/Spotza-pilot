import { useMemo, useState } from 'react';
import { CalendarCheck2, CarFront, Clock, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Divider,
  EmptyState,
  Modal,
} from '@/src/components';
import { DRIVER_ROUTES } from '@/src/constants/routes';
import { cn } from '@/src/utils/cn';
import { useDriverState } from '../context/DriverStateContext';
import type {
  DemoBookingItem,
  DemoBookingStatus,
} from '../types/driver.types';
import { formatCurrency } from '../utils/parkingFilters';

type BookingFilterTab = 'all' | DemoBookingStatus;

function getBookingBadgeVariant(status: DemoBookingStatus) {
  switch (status) {
    case 'active':
      return 'success' as const;
    case 'upcoming':
      return 'info' as const;
    case 'cancelled':
      return 'error' as const;
    case 'completed':
    default:
      return 'default' as const;
  }
}

function BookingSummaryCard({
  booking,
  onInspectDetails,
  onInspectSpace,
}: {
  booking: DemoBookingItem;
  onInspectDetails: (booking: DemoBookingItem) => void;
  onInspectSpace: (parkingId: string) => void;
}) {
  return (
    <Card
      header={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-[var(--spotza-deep-forest)]">
              {booking.parkingName}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--spotza-text-secondary)]">
              <MapPin
                className="h-3.5 w-3.5 shrink-0 text-[var(--spotza-emerald)]"
                aria-hidden="true"
              />
              <span>{booking.area}</span>
            </p>
          </div>
          <Badge variant={getBookingBadgeVariant(booking.status)}>
            {booking.statusLabel}
          </Badge>
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            Est. {formatCurrency(booking.estimatedTotal)}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onInspectSpace(booking.parkingId)}
            >
              View Space
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onInspectDetails(booking)}
            >
              Booking Details
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-2 text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
        <div className="flex items-center gap-2">
          <CalendarCheck2
            className="h-4 w-4 shrink-0 text-[var(--spotza-emerald)]"
            aria-hidden="true"
          />
          <span className="font-medium text-[var(--spotza-text-primary)]">
            {booking.dateLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Clock
            className="h-4 w-4 shrink-0 text-[var(--spotza-emerald)]"
            aria-hidden="true"
          />
          <span className="tabular-nums">
            {booking.timeRangeLabel} ({booking.durationLabel}) ·{' '}
            {booking.vehicleLabel}
          </span>
        </div>
      </div>
    </Card>
  );
}

const BOOKING_SECTIONS: ReadonlyArray<{
  status: DemoBookingStatus;
  title: string;
  emptyTitle: string;
  emptyDescription: string;
}> = [
  {
    status: 'active',
    title: 'Active Bookings (Demo)',
    emptyTitle: 'No active demo sessions',
    emptyDescription: 'Active in-progress parking demos appear here.',
  },
  {
    status: 'upcoming',
    title: 'Upcoming Bookings (Demo)',
    emptyTitle: 'No upcoming demo bookings',
    emptyDescription:
      'Use quick booking on any parking space to add a frontend preview entry.',
  },
  {
    status: 'completed',
    title: 'Completed Bookings (Demo)',
    emptyTitle: 'No completed demo bookings',
    emptyDescription: 'Completed demo parking summaries appear here.',
  },
  {
    status: 'cancelled',
    title: 'Cancelled Bookings (Demo)',
    emptyTitle: 'No cancelled demo bookings',
    emptyDescription: 'Cancelled demo parking records appear here.',
  },
];

export function MyBookings() {
  const navigate = useNavigate();
  const { demoBookings, clearDemoBookings, restoreDemoBookings } =
    useDriverState();
  const [activeTab, setActiveTab] = useState<BookingFilterTab>('all');
  const [selectedBooking, setSelectedBooking] =
    useState<DemoBookingItem | null>(null);

  const grouped = useMemo(() => {
    const map: Record<DemoBookingStatus, DemoBookingItem[]> = {
      active: [],
      upcoming: [],
      completed: [],
      cancelled: [],
    };
    for (const item of demoBookings) {
      map[item.status].push(item);
    }
    return map;
  }, [demoBookings]);

  const tabs: ReadonlyArray<{ id: BookingFilterTab; label: string }> = [
    { id: 'all', label: `All (${demoBookings.length})` },
    { id: 'active', label: `Active (${grouped.active.length})` },
    { id: 'upcoming', label: `Upcoming (${grouped.upcoming.length})` },
    { id: 'completed', label: `Completed (${grouped.completed.length})` },
    { id: 'cancelled', label: `Cancelled (${grouped.cancelled.length})` },
  ];

  const visibleSections =
    activeTab === 'all'
      ? BOOKING_SECTIONS
      : BOOKING_SECTIONS.filter((section) => section.status === activeTab);

  return (
    <Container maxWidth="xl" className="space-y-6 py-6 sm:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)]">
              My Bookings
            </h1>
            <Badge variant="info" showIcon={false}>
              Demo Data
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--spotza-text-secondary)]">
            Upcoming, active, completed, and cancelled parking summaries using
            clearly labeled demo records.
          </p>
        </div>

        {demoBookings.length > 0 ? (
          <Button variant="outline" size="sm" onClick={clearDemoBookings}>
            Preview Empty State
          </Button>
        ) : (
          <Button variant="primary" size="sm" onClick={restoreDemoBookings}>
            Restore Demo Bookings
          </Button>
        )}
      </div>

      <Alert variant="info" title="Demo Booking Records">
        Items shown here are frontend demo records only. Live reservations,
        cancellations, refunds, and receipts are not connected.
      </Alert>

      <div
        role="tablist"
        aria-label="Filter demo bookings"
        className="flex flex-wrap gap-1 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spotza-emerald)]',
              activeTab === tab.id
                ? 'bg-[var(--spotza-deep-forest)] text-[var(--spotza-white)]'
                : 'text-[var(--spotza-text-secondary)] hover:text-[var(--spotza-deep-forest)]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {demoBookings.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck2 className="h-5 w-5" />}
          title="No demo bookings to display"
          description="Explore sample parking spaces or restore the demo booking list to inspect active, upcoming, completed, and cancelled cards."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate(DRIVER_ROUTES.SEARCH)}
              >
                Explore Demo Parking
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={restoreDemoBookings}
              >
                Restore Demo Bookings
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-8">
          {visibleSections.map((section) => {
            const items = grouped[section.status];
            return (
              <section
                key={section.status}
                aria-labelledby={`${section.status}-bookings-heading`}
                className="space-y-4"
              >
                <h2
                  id={`${section.status}-bookings-heading`}
                  className="text-lg font-bold text-[var(--spotza-deep-forest)]"
                >
                  {section.title}
                </h2>

                {items.length === 0 ? (
                  <EmptyState
                    compact
                    title={section.emptyTitle}
                    description={section.emptyDescription}
                  />
                ) : (
                  <div className="grid gap-5 md:grid-cols-2">
                    {items.map((booking) => (
                      <BookingSummaryCard
                        key={booking.id}
                        booking={booking}
                        onInspectDetails={setSelectedBooking}
                        onInspectSpace={(parkingId) =>
                          navigate(`/driver/parking/${parkingId}`)
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title="Demo Booking Details"
        description="Frontend booking record preview only."
        footer={
          selectedBooking ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const targetId = selectedBooking.parkingId;
                  setSelectedBooking(null);
                  navigate(`/driver/parking/${targetId}`);
                }}
              >
                Open Parking Space
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedBooking(null)}
              >
                Close
              </Button>
            </>
          ) : null
        }
      >
        {selectedBooking && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[var(--spotza-deep-forest)]">
                  {selectedBooking.parkingName}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--spotza-text-secondary)]">
                  {selectedBooking.address}
                </p>
              </div>
              <Badge variant={getBookingBadgeVariant(selectedBooking.status)}>
                {selectedBooking.statusLabel}
              </Badge>
            </div>

            <div className="space-y-2.5 rounded-xl bg-[var(--spotza-warm-white)] p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--spotza-text-secondary)]">
                  Demo Date
                </span>
                <span className="font-semibold text-[var(--spotza-deep-forest)]">
                  {selectedBooking.dateLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--spotza-text-secondary)]">
                  Time Window
                </span>
                <span className="font-semibold tabular-nums text-[var(--spotza-deep-forest)]">
                  {selectedBooking.timeRangeLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--spotza-text-secondary)]">
                  Duration
                </span>
                <span className="font-semibold tabular-nums text-[var(--spotza-deep-forest)]">
                  {selectedBooking.durationLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[var(--spotza-text-secondary)]">
                  <CarFront className="h-3.5 w-3.5 text-[var(--spotza-emerald)]" />
                  Vehicle
                </span>
                <span className="font-semibold text-[var(--spotza-deep-forest)]">
                  {selectedBooking.vehicleLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--spotza-text-secondary)]">
                  Demo Rate
                </span>
                <span className="font-semibold tabular-nums text-[var(--spotza-deep-forest)]">
                  {formatCurrency(selectedBooking.hourlyRate)}/hr
                </span>
              </div>
              <Divider spacing="sm" />
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[var(--spotza-deep-forest)]">
                  Estimated Total
                </span>
                <span className="text-lg font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                  {formatCurrency(selectedBooking.estimatedTotal)}
                </span>
              </div>
            </div>

            {selectedBooking.notes && (
              <p className="text-xs leading-relaxed text-[var(--spotza-text-secondary)]">
                {selectedBooking.notes}
              </p>
            )}

            <Alert variant="warning" title="Live Booking Actions Deferred">
              Check-in codes, live cancellations, and payment receipts are not
              connected in Structure 03.
            </Alert>
          </div>
        )}
      </Modal>
    </Container>
  );
}
