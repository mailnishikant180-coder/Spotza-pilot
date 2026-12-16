import { env } from '@/src/app/env';

export type BackendConnectionStatus =
  | 'connected_configured'
  | 'demo_mode_unconfigured'
  | 'invalid_config';

export interface SupabaseConfigValidation {
  status: BackendConnectionStatus;
  isConfigured: boolean;
  isDemoMode: boolean;
  url: string | null;
  anonKey: string | null;
  missingKeys: readonly ('VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY' | 'VITE_SUPABASE_ANON_KEY')[];
  validationError: string | null;
  statusMessage: string;
}

let hasLoggedDevWarning = false;

function isValidSupabaseUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    const isHttps = parsed.protocol === 'https:';
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    return isHttps || isLocalHttp;
  } catch {
    return false;
  }
}

function isLikelyServiceRoleKey(key: string): boolean {
  // Never permit service_role JWT or sb_secret_* keys inside browser bundles.
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(parts[1])) as { role?: unknown };
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}

/**
 * Validates public Supabase environment configuration without throwing during
 * app startup so SPOTZA cleanly preserves Demo Mode when unconfigured.
 */
export function validateSupabaseConfig(): SupabaseConfigValidation {
  const url = env.supabaseUrl;
  const anonKey = env.supabaseAnonKey;
  const missingKeys: ('VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY' | 'VITE_SUPABASE_ANON_KEY')[] = [];

  if (!url) missingKeys.push('VITE_SUPABASE_URL');
  if (!anonKey) missingKeys.push('VITE_SUPABASE_PUBLISHABLE_KEY');

  if (missingKeys.length > 0) {
    const validationError = `Missing Supabase environment configuration: ${missingKeys.join(
      ', '
    )}. SPOTZA is running in isolated Demo Mode. Configure these variables in .env.local for live backend connectivity.`;

    if (env.isDevelopment && !hasLoggedDevWarning) {
      hasLoggedDevWarning = true;
      console.warn(`[SPOTZA Backend Config] ${validationError}`);
    }

    return {
      status: 'demo_mode_unconfigured',
      isConfigured: false,
      isDemoMode: true,
      url: null,
      anonKey: null,
      missingKeys,
      validationError,
      statusMessage:
        'Demo Mode active (Supabase credentials not configured; database writes are disabled).',
    };
  }

  if (!isValidSupabaseUrl(url!)) {
    const validationError =
      'Invalid VITE_SUPABASE_URL format. Expected an https:// Supabase project URL (or http://localhost for local Supabase CLI).';
    if (env.isDevelopment && !hasLoggedDevWarning) {
      hasLoggedDevWarning = true;
      console.error(`[SPOTZA Backend Config] ${validationError}`);
    }
    return {
      status: 'invalid_config',
      isConfigured: false,
      isDemoMode: true,
      url: null,
      anonKey: null,
      missingKeys: [],
      validationError,
      statusMessage:
        'Invalid Supabase URL configuration; running safely in Demo Mode.',
    };
  }

  if (isLikelyServiceRoleKey(anonKey!)) {
    const validationError =
      'Security block: VITE_SUPABASE_ANON_KEY appears to contain a privileged service-role or secret key. Use only the public anon key in frontend code.';
    if (env.isDevelopment && !hasLoggedDevWarning) {
      hasLoggedDevWarning = true;
      console.error(`[SPOTZA Backend Config] ${validationError}`);
    }
    return {
      status: 'invalid_config',
      isConfigured: false,
      isDemoMode: true,
      url: null,
      anonKey: null,
      missingKeys: [],
      validationError,
      statusMessage:
        'Privileged key rejected in browser environment; running safely in Demo Mode.',
    };
  }

  return {
    status: 'connected_configured',
    isConfigured: true,
    isDemoMode: false,
    url: url!,
    anonKey: anonKey!,
    missingKeys: [],
    validationError: null,
    statusMessage: 'Supabase client configured with public anon credentials.',
  };
}

export function isSupabaseConfigured(): boolean {
  return validateSupabaseConfig().isConfigured;
}

export function getBackendConnectionStatus(): BackendConnectionStatus {
  return validateSupabaseConfig().status;
}
