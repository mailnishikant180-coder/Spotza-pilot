import { ArrowLeftRight, Building2, CarFront } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '@/src/app/RoleContext';
import { Alert, Badge, Button, Card, Container, Logo } from '@/src/components';
import { DRIVER_ROUTES } from '@/src/constants/routes';
import { useDriverState } from '@/src/pages/driver/context/DriverStateContext';

export function HostRolePlaceholderPage() {
  const navigate = useNavigate();
  const { switchRole } = useRole();
  const { vehicles, savedParkingIds, demoBookings } = useDriverState();

  const handleSwitchToDriver = () => {
    switchRole('driver');
    navigate(DRIVER_ROUTES.HOME);
  };

  return (
    <div className="min-h-screen bg-[var(--spotza-warm-white)] text-[var(--spotza-text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)]/95 backdrop-blur-md">
        <Container
          maxWidth="xl"
          className="flex h-14 items-center justify-between gap-4 md:h-16"
        >
          <div className="flex items-center gap-2.5">
            <Logo size="sm" />
            <Badge variant="info" showIcon={false}>
              Owner / Partner Mode
            </Badge>
          </div>

          <Button
            variant="secondary"
            size="sm"
            leftIcon={<ArrowLeftRight className="h-4 w-4 text-[var(--spotza-emerald)]" />}
            onClick={handleSwitchToDriver}
          >
            Switch to Driver
          </Button>
        </Container>
      </header>

      <main className="py-10">
        <Container maxWidth="md" className="space-y-6">
          <Alert variant="info" title="Structure 04 Placeholder">
            You are currently viewing the Owner / Business Partner role entry.
            Space listing creation, pricing schedules, and host analytics are
            intentionally deferred to Structure 04.
          </Alert>

          <Card
            padding="lg"
            header={
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--spotza-mint)] text-[var(--spotza-deep-forest)]"
                  >
                    <Building2 className="h-5 w-5 text-[var(--spotza-emerald)]" />
                  </span>
                  <div>
                    <h1 className="text-xl font-extrabold text-[var(--spotza-deep-forest)]">
                      List &amp; Manage Parking
                    </h1>
                    <p className="text-xs text-[var(--spotza-text-secondary)]">
                      Owner &amp; Business Partner Workspace Placeholder
                    </p>
                  </div>
                </div>
                <Badge variant="warning" showIcon={false}>
                  Coming in Structure 04
                </Badge>
              </div>
            }
            footer={
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-[var(--spotza-text-secondary)]">
                  Your driver session ({vehicles.length} vehicles,{' '}
                  {savedParkingIds.length} saved spots, {demoBookings.length} demo
                  bookings) remains preserved.
                </span>
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<CarFront className="h-4 w-4" />}
                  onClick={handleSwitchToDriver}
                >
                  Switch to Find Parking (Driver)
                </Button>
              </div>
            }
          >
            <p className="text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
              SPOTZA supports both Drivers and Parking Owners / Business Partners
              under a single account session. Switching back to Driver mode
              returns you immediately without logging out or clearing saved demo
              vehicles, favorites, or bookings.
            </p>
          </Card>
        </Container>
      </main>
    </div>
  );
}
