/**
 * Public frontend environment configuration.
 * Only variables prefixed with VITE_ are exposed by Vite to the browser bundle.
 * Server-side secrets (e.g., service role keys, private API keys) must NEVER be accessed here.
 */
function normalizeEnvValue(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeMapProvider(
  value: string | undefined
): 'none' | 'google-maps' | 'mapbox' {
  const normalized = value?.trim().toLowerCase();
  if (normalized === 'google-maps') return 'google-maps';
  if (normalized === 'mapbox') return 'mapbox';
  return 'none';
}

export interface PublicEnvConfig {
  appName: string;
  appEnv: string;
  isDevelopment: boolean;
  isProduction: boolean;
  geocodingEndpoint: string | null;
  mapProvider: 'none' | 'google-maps' | 'mapbox';
  googleMapsApiKey: string | null;
  mapboxAccessToken: string | null;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

export const env: PublicEnvConfig = {
  appName: import.meta.env?.VITE_APP_NAME || 'SPOTZA',
  appEnv:
    import.meta.env?.VITE_APP_ENV || import.meta.env?.MODE || 'development',
  isDevelopment: Boolean(import.meta.env?.DEV),
  isProduction: Boolean(import.meta.env?.PROD),
  geocodingEndpoint: normalizeEnvValue(import.meta.env?.VITE_GEOCODING_ENDPOINT),
  mapProvider: normalizeMapProvider(import.meta.env?.VITE_MAP_PROVIDER),
  googleMapsApiKey: normalizeEnvValue(import.meta.env?.VITE_GOOGLE_MAPS_API_KEY),
  mapboxAccessToken: normalizeEnvValue(import.meta.env?.VITE_MAPBOX_ACCESS_TOKEN),
  supabaseUrl: normalizeEnvValue(import.meta.env?.VITE_SUPABASE_URL),
  supabaseAnonKey:
    normalizeEnvValue(import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY) ||
    normalizeEnvValue(import.meta.env?.VITE_SUPABASE_ANON_KEY),
};
