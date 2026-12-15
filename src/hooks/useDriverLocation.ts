import { useCallback, useState } from 'react';
import {
  captureOneTimeGpsLocation,
  geocodingService,
  getAccuracyQuality,
  isGeolocationSupported,
} from '@/src/services/locationService';
import type {
  AccuracyQuality,
  CapturedGpsLocation,
  GeolocationPermissionStatus,
  GpsCaptureError,
} from '@/src/types';

export interface UseDriverLocationResult {
  status: GeolocationPermissionStatus;
  capturedLocation: CapturedGpsLocation | null;
  accuracyQuality: AccuracyQuality | null;
  resolvedAddress: string | null;
  isGeocoding: boolean;
  isGeocodingConfigured: boolean;
  isLocationConfirmed: boolean;
  confirmedLabel: string;
  errorMessage: string | null;
  isSupported: boolean;
  requestCurrentLocation: () => Promise<CapturedGpsLocation | null>;
  confirmLocation: (labelOverride?: string) => void;
  clearLocation: () => void;
}

export function useDriverLocation(): UseDriverLocationResult {
  const supported = isGeolocationSupported();
  const [status, setStatus] = useState<GeolocationPermissionStatus>(() =>
    supported ? 'idle' : 'unsupported'
  );
  const [capturedLocation, setCapturedLocation] =
    useState<CapturedGpsLocation | null>(null);
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isLocationConfirmed, setIsLocationConfirmed] = useState(false);
  const [confirmedLabel, setConfirmedLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    supported
      ? null
      : 'This browser does not support Geolocation. Use manual location entry instead.'
  );

  const requestCurrentLocation = useCallback(async () => {
    if (!isGeolocationSupported()) {
      setStatus('unsupported');
      setErrorMessage(
        'This browser does not support Geolocation. Use manual location entry instead.'
      );
      return null;
    }

    setStatus('requesting');
    setErrorMessage(null);
    setResolvedAddress(null);
    setIsLocationConfirmed(false);

    try {
      const location = await captureOneTimeGpsLocation();
      setCapturedLocation(location);
      setStatus('granted');

      if (geocodingService.isConfigured) {
        setIsGeocoding(true);
        const geocodeResult = await geocodingService.reverseGeocode(
          location.latitude,
          location.longitude
        );
        setIsGeocoding(false);

        if (geocodeResult) {
          setResolvedAddress(geocodeResult.formattedAddress);
          setConfirmedLabel(geocodeResult.formattedAddress);
        } else {
          setConfirmedLabel('');
        }
      } else {
        setConfirmedLabel('');
      }

      return location;
    } catch (err) {
      const gpsError = err as GpsCaptureError;
      setStatus(gpsError.status ?? 'unavailable');
      setErrorMessage(
        gpsError.message ??
          'Unable to capture device location. Please enter a location manually.'
      );
      setCapturedLocation(null);
      return null;
    }
  }, []);

  const confirmLocation = useCallback(
    (labelOverride?: string) => {
      const trimmed = labelOverride?.trim();
      if (trimmed) {
        setConfirmedLabel(trimmed);
      } else if (resolvedAddress) {
        setConfirmedLabel(resolvedAddress);
      } else if (capturedLocation) {
        setConfirmedLabel(
          `GPS (${capturedLocation.latitude.toFixed(4)}, ${capturedLocation.longitude.toFixed(4)})`
        );
      }
      setIsLocationConfirmed(true);
    },
    [capturedLocation, resolvedAddress]
  );

  const clearLocation = useCallback(() => {
    setCapturedLocation(null);
    setResolvedAddress(null);
    setIsLocationConfirmed(false);
    setConfirmedLabel('');
    setErrorMessage(null);
    setStatus(isGeolocationSupported() ? 'idle' : 'unsupported');
  }, []);

  const accuracyQuality = capturedLocation
    ? getAccuracyQuality(capturedLocation.accuracyMeters)
    : null;

  return {
    status,
    capturedLocation,
    accuracyQuality,
    resolvedAddress,
    isGeocoding,
    isGeocodingConfigured: geocodingService.isConfigured,
    isLocationConfirmed,
    confirmedLabel,
    errorMessage,
    isSupported: supported,
    requestCurrentLocation,
    confirmLocation,
    clearLocation,
  };
}
