/**
 * Public frontend environment configuration.
 * Only variables prefixed with VITE_ are exposed by Vite to the browser bundle.
 * Server-side secrets (e.g., service role keys, private API keys) must NEVER be accessed here.
 */
export interface PublicEnvConfig {
  appName: string;
  appEnv: string;
  isDevelopment: boolean;
  isProduction: boolean;
  geocodingEndpoint: string | null;
}

export const env: PublicEnvConfig = {
  appName: import.meta.env.VITE_APP_NAME || 'SPOTZA',
  appEnv: import.meta.env.VITE_APP_ENV || import.meta.env.MODE || 'development',
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
  geocodingEndpoint: import.meta.env.VITE_GEOCODING_ENDPOINT || null,
};
