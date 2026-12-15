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

export interface PublicEnvConfig {
  appName: string;
  appEnv: string;
  isDevelopment: boolean;
  isProduction: boolean;
  geocodingEndpoint: string | null;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

export const env: PublicEnvConfig = {
  appName: import.meta.env.VITE_APP_NAME || 'SPOTZA',
  appEnv: import.meta.env.VITE_APP_ENV || import.meta.env.MODE || 'development',
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
  geocodingEndpoint: normalizeEnvValue(import.meta.env.VITE_GEOCODING_ENDPOINT),
  supabaseUrl: normalizeEnvValue(import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: normalizeEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY),
};
