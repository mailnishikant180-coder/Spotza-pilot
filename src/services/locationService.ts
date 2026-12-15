import { env } from '@/src/app/env';
import type {
  AccuracyQuality,
  CapturedGpsLocation,
  GeocodingServiceAdapter,
  GpsCaptureError,
  ReverseGeocodeResult,
} from '@/src/types';

export const INACCURATE_THRESHOLD_METERS = 250;
export const HIGH_ACCURACY_THRESHOLD_METERS = 50;

export function getAccuracyQuality(accuracyMeters: number): AccuracyQuality {
  if (accuracyMeters <= HIGH_ACCURACY_THRESHOLD_METERS) return 'high';
  if (accuracyMeters <= INACCURATE_THRESHOLD_METERS) return 'moderate';
  return 'low';
}

export function isGeolocationSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    'geolocation' in navigator
  );
}

/**
 * Performs a one-time browser Geolocation capture.
 * Never uses continuous watchPosition or background tracking.
 */
export function captureOneTimeGpsLocation(
  options: PositionOptions = {
    enableHighAccuracy: true,
    timeout: 12000,
    maximumAge: 0,
  }
): Promise<CapturedGpsLocation> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      const unsupportedError: GpsCaptureError = {
        status: 'unsupported',
        message:
          'This browser does not support device location services. Enter a location manually instead.',
      };
      reject(unsupportedError);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: Math.round(position.coords.accuracy),
          capturedAt: position.timestamp || Date.now(),
        });
      },
      (geoError) => {
        let mappedError: GpsCaptureError;

        switch (geoError.code) {
          case geoError.PERMISSION_DENIED:
            mappedError = {
              status: 'denied',
              message:
                'Location permission was denied. You can allow access in your browser settings or enter a location manually.',
            };
            break;
          case geoError.TIMEOUT:
            mappedError = {
              status: 'timeout',
              message:
                'Location request timed out before GPS coordinates were received. Try again or enter a location manually.',
            };
            break;
          case geoError.POSITION_UNAVAILABLE:
          default:
            mappedError = {
              status: 'unavailable',
              message:
                'GPS location is currently unavailable on this device. Please enter your location manually.',
            };
            break;
        }

        reject(mappedError);
      },
      options
    );
  });
}

/**
 * Future-ready reverse geocoding adapter.
 * Only calls a configured public endpoint (VITE_GEOCODING_ENDPOINT).
 * Never hardcodes API keys or fabricates street addresses.
 */
export const geocodingService: GeocodingServiceAdapter = {
  isConfigured: Boolean(env.geocodingEndpoint),

  async reverseGeocode(
    latitude: number,
    longitude: number
  ): Promise<ReverseGeocodeResult | null> {
    if (!env.geocodingEndpoint) {
      return null;
    }

    try {
      const url = new URL(env.geocodingEndpoint, window.location.origin);
      url.searchParams.set('lat', String(latitude));
      url.searchParams.set('lng', String(longitude));

      const response = await fetch(url.toString(), {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as {
        formattedAddress?: unknown;
        locality?: unknown;
        provider?: unknown;
      };

      if (typeof data.formattedAddress !== 'string' || !data.formattedAddress.trim()) {
        return null;
      }

      return {
        formattedAddress: data.formattedAddress.trim(),
        locality: typeof data.locality === 'string' ? data.locality.trim() : undefined,
        provider:
          typeof data.provider === 'string'
            ? data.provider.trim()
            : 'configured-service',
      };
    } catch {
      return null;
    }
  },
};

/**
 * Haversine distance utility prepared for future coordinate-based parking search.
 */
export function calculateDistanceKm(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(toLat - fromLat);
  const dLng = toRad(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(fromLat)) *
      Math.cos(toRad(toLat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((earthRadiusKm * c).toFixed(2));
}
