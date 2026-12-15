import { useMemo, useState } from 'react';
import { CalendarCheck2, Clock, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
} from '@/src/components';
import { DRIVER_ROUTES } from '@/src/constants/routes';
import { cn } from '@/src/utils/cn';
import { useDriverState } from '../context/DriverStateContext';
import type { DemoBookingItem } from '../types/driver.types';
import { formatCurrency } from '../utils/parkingFilters';

type BookingFilterTab = 'all' | 'upcoming' | 'past';

function BookingSummaryCard({
  booking,
  onInspectSpace,
}: {
  booking: DemoBookingItem;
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
          <Badge variant={booking.status === 'upcoming' ? 'success' : 'default'}>
            {booking.statusLabel}
          </Badge>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            Est. {formatCurrency(booking.estimatedTotal)}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onInspectSpace(booking.parkingId)}
          >
            View Space
          </Button>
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
            {booking.timeRangeLabel} ({booking.durationHours}h) ·{' '}
            {booking.vehicleLabel}
          </span>
        </div>
      </div>
    </Card>
  );
}

export function MyBookings() {
  const navigate = useNavigate();
  const { demoBookings, clearDemoBookings, restoreDemoBookings } =
    useDriverState();
  const [activeTab, setActiveTab] = useState<BookingFilterTab>('all');

  const upcomingBookings = useMemo(
    () => demoBookings.filter((item) => item.status === 'upcoming'),
    [demoBookings]
  );

  const pastBookings = useMemo(
    () => demoBookings.filter((item) => item.status === 'past'),
    [demoBookings]
  );

  const showUpcoming = activeTab === 'all' || activeTab === 'upcoming';
  const showPast = activeTab === 'all' || activeTab === 'past';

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
            Upcoming and past parking summaries using clearly labeled demo records.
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
        Items shown here are static frontend demo examples. Live reservations,
        cancellations, and receipts are not connected.
      </Alert>

      <div
        role="tablist"
        aria-label="Filter demo bookings"
        className="inline-flex rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-1"
      >
        {(
          [
            { id: 'all', label: `All (${demoBookings.length})` },
            { id: 'upcoming', label: `Upcoming (${upcomingBookings.length})` },
            { id: 'past', label: `Past (${pastBookings.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors sm:text-sm',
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
          description="Explore sample parking spaces or restore the demo booking list to preview upcoming and past booking cards."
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
          {showUpcoming && (
            <section aria-labelledby="upcoming-bookings-heading" className="space-y-4">
              <h2
                id="upcoming-bookings-heading"
                className="text-lg font-bold text-[var(--spotza-deep-forest)]"
              >
                Upcoming Bookings (Demo)
              </h2>

              {upcomingBookings.length === 0 ? (
                <EmptyState
                  compact
                  title="No upcoming demo bookings"
                  description="Restore demo data or switch tabs to view past demo bookings."
                />
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {upcomingBookings.map((booking) => (
                    <BookingSummaryCard
                      key={booking.id}
                      booking={booking}
                      onInspectSpace={(parkingId) =>
                        navigate(`/driver/parking/${parkingId}`)
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {showPast && (
            <section aria-labelledby="past-bookings-heading" className="space-y-4">
              <h2
                id="past-bookings-heading"
                className="text-lg font-bold text-[var(--spotza-deep-forest)]"
              >
                Past Bookings (Demo)
              </h2>

              {pastBookings.length === 0 ? (
                <EmptyState
                  compact
                  title="No past demo bookings"
                  description="Past demo bookings will appear here when present."
                />
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {pastBookings.map((booking) => (
                    <BookingSummaryCard
                      key={booking.id}
                      booking={booking}
                      onInspectSpace={(parkingId) =>
                        navigate(`/driver/parking/${parkingId}`)
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </Container>
  );
}
