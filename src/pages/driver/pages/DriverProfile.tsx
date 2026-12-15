import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CarFront,
  HelpCircle,
  Mail,
  Phone,
  Settings,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Container,
  Divider,
  Modal,
} from '@/src/components';
import { DRIVER_ROUTES } from '@/src/constants/routes';
import { useDriverState } from '../context/DriverStateContext';

export function DriverProfile() {
  const navigate = useNavigate();
  const { vehicles, defaultVehicle, demoBookings, notify } = useDriverState();

  const [evPreferred, setEvPreferred] = useState(true);
  const [coveredPreferred, setCoveredPreferred] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);

  return (
    <Container maxWidth="lg" className="space-y-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)]">
              Driver Profile
            </h1>
            <Badge variant="info" showIcon={false}>
              Placeholder
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--spotza-text-secondary)]">
            Profile layout, vehicle &amp; booking shortcuts, and placeholder settings.
          </p>
        </div>
      </div>

      <Alert variant="info" title="Authentication Not Connected">
        This profile displays placeholder driver details only. Account sign-in and
        persistent personal data storage are not implemented in Structure 03.
      </Alert>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <Card
            header={
              <div className="flex items-center gap-4">
                <Avatar name="Demo Driver" size="xl" />
                <div>
                  <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
                    Alex Mercer (Demo)
                  </h2>
                  <p className="text-xs font-medium text-[var(--spotza-secondary-green)]">
                    SPOTZA Driver Preview Account
                  </p>
                </div>
              </div>
            }
          >
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Mail
                  className="h-4 w-4 shrink-0 text-[var(--spotza-emerald)]"
                  aria-hidden="true"
                />
                <span className="text-[var(--spotza-text-primary)]">
                  driver.placeholder@spotza.example
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Phone
                  className="h-4 w-4 shrink-0 text-[var(--spotza-emerald)]"
                  aria-hidden="true"
                />
                <span className="tabular-nums text-[var(--spotza-text-secondary)]">
                  +1 (000) 000-0199 · Contact placeholder
                </span>
              </div>
            </div>
          </Card>

          <Card
            header={
              <div className="flex items-center gap-2">
                <HelpCircle
                  className="h-4 w-4 text-[var(--spotza-emerald)]"
                  aria-hidden="true"
                />
                <h2 className="text-base font-bold text-[var(--spotza-deep-forest)]">
                  Help &amp; Support Placeholder
                </h2>
              </div>
            }
          >
            <p className="text-sm leading-relaxed text-[var(--spotza-text-secondary)]">
              Access driver onboarding guidance and demo walkthrough notes. Live
              support ticketing is reserved for a later phase.
            </p>
            <div className="mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsHelpModalOpen(true)}
              >
                Open Support Placeholder
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card
              interactive
              onClick={() => navigate(DRIVER_ROUTES.VEHICLES)}
              header={
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--spotza-deep-forest)]">
                    <CarFront className="h-4 w-4 text-[var(--spotza-emerald)]" />
                    Saved Vehicles
                  </span>
                  <Badge variant="success" showIcon={false}>
                    {vehicles.length}
                  </Badge>
                </div>
              }
            >
              <p className="text-xs text-[var(--spotza-text-secondary)]">
                Active default:{' '}
                <strong className="text-[var(--spotza-deep-forest)]">
                  {defaultVehicle ? defaultVehicle.label : 'None selected'}
                </strong>
              </p>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--spotza-secondary-green)]">
                <span>Manage demo garage</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Card>

            <Card
              interactive
              onClick={() => navigate(DRIVER_ROUTES.BOOKINGS)}
              header={
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--spotza-deep-forest)]">
                    <CalendarCheck2 className="h-4 w-4 text-[var(--spotza-emerald)]" />
                    My Bookings
                  </span>
                  <Badge variant="default" showIcon={false}>
                    {demoBookings.length}
                  </Badge>
                </div>
              }
            >
              <p className="text-xs text-[var(--spotza-text-secondary)]">
                Inspect upcoming and past demo parking summaries.
              </p>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--spotza-secondary-green)]">
                <span>View demo bookings</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Card>
          </div>

          <Card
            header={
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-base font-bold text-[var(--spotza-deep-forest)]">
                  <Settings className="h-4 w-4 text-[var(--spotza-emerald)]" />
                  Settings Placeholder
                </span>
                <Badge variant="default" showIcon={false}>
                  Local Only
                </Badge>
              </div>
            }
          >
            <div className="space-y-2">
              <Checkbox
                label="Prioritize EV charging bays in preview"
                description="Session-only preference toggle placeholder."
                checked={evPreferred}
                onChange={(e) => {
                  setEvPreferred(e.target.checked);
                  notify(
                    'info',
                    'Preference Updated',
                    'Placeholder setting updated for this session only.'
                  );
                }}
              />
              <Divider spacing="none" />
              <Checkbox
                label="Prefer covered parking structures"
                description="Session-only preference toggle placeholder."
                checked={coveredPreferred}
                onChange={(e) => {
                  setCoveredPreferred(e.target.checked);
                  notify(
                    'info',
                    'Preference Updated',
                    'Placeholder setting updated for this session only.'
                  );
                }}
              />
            </div>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
        title="Help &amp; Support Placeholder"
        description="Structure 03 Driver Interface Reference"
        footer={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsHelpModalOpen(false)}
          >
            Close
          </Button>
        }
      >
        <div className="space-y-3 text-sm text-[var(--spotza-text-secondary)]">
          <p>
            This SPOTZA Driver Interface preview demonstrates navigation, search
            filtering, vehicle garage CRUD, saved spaces, and booking price previews
            using local frontend state only.
          </p>
          <p>
            Live customer support chat, phone callbacks, and dispute tickets will be
            connected alongside backend services in future structures.
          </p>
        </div>
      </Modal>
    </Container>
  );
}
