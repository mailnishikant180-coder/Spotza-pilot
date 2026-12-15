import { useEffect, useState } from 'react';
import {
  Check,
  LocateFixed,
  Navigation,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
} from '@/src/components';
import type { UseDriverLocationResult } from '@/src/hooks/useDriverLocation';
import { INACCURATE_THRESHOLD_METERS } from '@/src/services/locationService';

export interface DriverLocationControlProps {
  driverLocation: UseDriverLocationResult;
  onConfirmForNearby?: (confirmedLabel: string) => void;
  onManualOverrideFocus?: () => void;
  compact?: boolean;
}

function formatCapturedTimestamp(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export function DriverLocationControl({
  driverLocation,
  onConfirmForNearby,
  onManualOverrideFocus,
  compact = false,
}: DriverLocationControlProps) {
  const {
    status,
    capturedLocation,
    accuracyQuality,
    resolvedAddress,
    isGeocoding,
    isGeocodingConfigured,
    isLocationConfirmed,
    confirmedLabel,
    errorMessage,
    requestCurrentLocation,
    confirmLocation,
    clearLocation,
  } = driverLocation;

  const [editableLabel, setEditableLabel] = useState(confirmedLabel);

  useEffect(() => {
    if (resolvedAddress) {
      setEditableLabel(resolvedAddress);
    } else if (confirmedLabel) {
      setEditableLabel(confirmedLabel);
    } else {
      setEditableLabel('');
    }
  }, [resolvedAddress, confirmedLabel]);

  const handleRequestLocation = async () => {
    await requestCurrentLocation();
  };

  const handleConfirm = () => {
    const labelToSave =
      editableLabel.trim() ||
      resolvedAddress ||
      (capturedLocation
        ? `GPS (${capturedLocation.latitude.toFixed(4)}, ${capturedLocation.longitude.toFixed(4)})`
        : '');

    confirmLocation(labelToSave);
    onConfirmForNearby?.(labelToSave);
  };

  const isErrorState =
    status === 'denied' ||
    status === 'unavailable' ||
    status === 'timeout' ||
    status === 'unsupported';

  return (
    <Card
      padding={compact ? 'sm' : 'md'}
      className="border-[var(--spotza-emerald)]/25 bg-[var(--spotza-warm-white)]/65"
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--spotza-deep-forest)]">
                <Navigation
                  className="h-4 w-4 text-[var(--spotza-emerald)]"
                  aria-hidden="true"
                />
                Current GPS Location
              </span>
              {status === 'granted' && isLocationConfirmed && (
                <Badge variant="success">Confirmed</Badge>
              )}
              {status === 'granted' && !isLocationConfirmed && (
                <Badge variant="info">Captured · Confirm Below</Badge>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[var(--spotza-text-secondary)]">
              One-time location check requested only when you tap the button.
              SPOTZA does not continuously track you or share precise coordinates
              with parking owners without your consent.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="md"
              isLoading={status === 'requesting'}
              loadingText="Locating..."
              leftIcon={<LocateFixed className="h-4 w-4" />}
              onClick={handleRequestLocation}
            >
              Use My Current Location
            </Button>

            {capturedLocation && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<X className="h-4 w-4" />}
                onClick={() => {
                  setEditableLabel('');
                  clearLocation();
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Permission Denied / Error / Unsupported States */}
        {isErrorState && errorMessage && (
          <Alert
            variant={status === 'denied' ? 'error' : 'warning'}
            title={
              status === 'denied'
                ? 'Location Permission Denied'
                : status === 'timeout'
                  ? 'GPS Request Timed Out'
                  : status === 'unsupported'
                    ? 'Geolocation Not Supported'
                    : 'GPS Unavailable'
            }
          >
            <div className="space-y-3">
              <p>{errorMessage}</p>
              <div className="flex flex-wrap gap-2">
                {(status === 'timeout' || status === 'unavailable') && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={handleRequestLocation}
                  >
                    Retry GPS Capture
                  </Button>
                )}
                {onManualOverrideFocus && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onManualOverrideFocus}
                  >
                    Enter Location Manually
                  </Button>
                )}
              </div>
            </div>
          </Alert>
        )}

        {/* Captured GPS Coordinates, Accuracy, Timestamp & Confirmation */}
        {status === 'granted' && capturedLocation && (
          <div className="space-y-4 rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] p-4">
            {accuracyQuality === 'low' && (
              <Alert variant="warning" title="Low GPS Accuracy Detected">
                Reported accuracy is ±{capturedLocation.accuracyMeters} m (over{' '}
                {INACCURATE_THRESHOLD_METERS} m threshold). Confirm or enter a
                manual area name for more reliable results.
              </Alert>
            )}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-[11px] font-bold text-[var(--spotza-text-secondary)]">
                  Latitude
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--spotza-deep-forest)]">
                  {capturedLocation.latitude.toFixed(6)}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-bold text-[var(--spotza-text-secondary)]">
                  Longitude
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-[var(--spotza-deep-forest)]">
                  {capturedLocation.longitude.toFixed(6)}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-bold text-[var(--spotza-text-secondary)]">
                  GPS Accuracy
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold tabular-nums text-[var(--spotza-deep-forest)]">
                    ±{capturedLocation.accuracyMeters} m
                  </span>
                  <Badge
                    variant={
                      accuracyQuality === 'high'
                        ? 'success'
                        : accuracyQuality === 'moderate'
                          ? 'info'
                          : 'warning'
                    }
                    showIcon={false}
                  >
                    {accuracyQuality === 'high'
                      ? 'High'
                      : accuracyQuality === 'moderate'
                        ? 'Moderate'
                        : 'Inaccurate'}
                  </Badge>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold text-[var(--spotza-text-secondary)]">
                  Captured At
                </p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--spotza-text-primary)]">
                  {formatCapturedTimestamp(capturedLocation.capturedAt)}
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-[var(--spotza-warm-white)] px-3 py-2 text-xs text-[var(--spotza-text-secondary)]">
              {isGeocoding ? (
                <span>Looking up readable address from configured geocoding service...</span>
              ) : resolvedAddress ? (
                <span>
                  Detected address:{' '}
                  <strong className="text-[var(--spotza-deep-forest)]">
                    {resolvedAddress}
                  </strong>
                </span>
              ) : isGeocodingConfigured ? (
                <span>
                  Reverse geocoding did not return an address for these coordinates.
                  Confirm coordinates or enter an area label below.
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert
                    className="h-3.5 w-3.5 shrink-0 text-[var(--spotza-secondary-green)]"
                    aria-hidden="true"
                  />
                  Reverse geocoding service is not configured yet. Showing exact
                  device coordinates; you can optionally name or correct this area
                  below.
                </span>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Confirm or Correct Location Label"
                  placeholder="Optional readable area (e.g. Midtown Core) or leave blank for GPS coords"
                  value={editableLabel}
                  onChange={(e) => setEditableLabel(e.target.value)}
                />
              </div>

              <Button
                variant="secondary"
                size="md"
                leftIcon={<Check className="h-4 w-4" />}
                onClick={handleConfirm}
              >
                {onConfirmForNearby ? 'Confirm & Search Nearby' : 'Confirm Location'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
