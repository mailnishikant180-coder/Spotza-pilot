export type GeolocationPermissionStatus =
  | 'idle'
  | 'requesting'
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'timeout'
  | 'unsupported';

export type AccuracyQuality = 'high' | 'moderate' | 'low';

/**
 * Captured browser Geolocation reading.
 * Latitude, longitude, accuracy, and capture timestamp are kept strictly separate.
 */
export interface CapturedGpsLocation {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  capturedAt: number;
}

export interface ReverseGeocodeResult {
  formattedAddress: string;
  locality?: string;
  provider: string;
}

export interface GeocodingServiceAdapter {
  isConfigured: boolean;
  reverseGeocode: (
    latitude: number,
    longitude: number
  ) => Promise<ReverseGeocodeResult | null>;
}

export interface GpsCaptureError {
  status: Exclude<
    GeolocationPermissionStatus,
    'idle' | 'requesting' | 'granted'
  >;
  message: string;
}
