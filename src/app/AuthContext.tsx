import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  AuthEntryStatus,
  PlaceholderCustomerSession,
  Structure07AuthAdapter,
} from '@/src/types/auth';

const PREVIEW_AUTH_SESSION_KEY = 'spotza_preview_auth_state';

const DEMO_RETURNING_SESSION: PlaceholderCustomerSession = {
  customerId: 'demo-customer-preview',
  displayName: 'Alex Mercer (Demo)',
  emailPlaceholder: 'driver.placeholder@spotza.example',
  isPlaceholderSession: true,
  sessionKind: 'returning-preview',
};

function readTabAuthPreviewState(): AuthEntryStatus {
  try {
    const stored = window.sessionStorage.getItem(PREVIEW_AUTH_SESSION_KEY);
    if (stored === 'unauthenticated') {
      return 'unauthenticated';
    }
    return 'authenticated';
  } catch {
    return 'authenticated';
  }
}

export interface AuthContextValue extends Structure07AuthAdapter {
  authStatus: AuthEntryStatus;
  isAuthenticated: boolean;
  session: PlaceholderCustomerSession | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authStatus, setAuthStatus] = useState<AuthEntryStatus>(() =>
    readTabAuthPreviewState()
  );

  const session = useMemo<PlaceholderCustomerSession | null>(
    () => (authStatus === 'authenticated' ? DEMO_RETURNING_SESSION : null),
    [authStatus]
  );

  const restoreSession = useCallback(async () => {
    return authStatus === 'authenticated' ? DEMO_RETURNING_SESSION : null;
  }, [authStatus]);

  const beginSignInPreview = useCallback(() => {
    setAuthStatus('authenticated');
    try {
      window.sessionStorage.setItem(PREVIEW_AUTH_SESSION_KEY, 'authenticated');
    } catch {
      /* Ignore storage restrictions */
    }
  }, []);

  const signOutPreview = useCallback(() => {
    setAuthStatus('unauthenticated');
    try {
      window.sessionStorage.setItem(PREVIEW_AUTH_SESSION_KEY, 'unauthenticated');
    } catch {
      /* Ignore storage restrictions */
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      authStatus,
      isAuthenticated: authStatus === 'authenticated',
      session,
      restoreSession,
      beginSignInPreview,
      signOutPreview,
    }),
    [
      authStatus,
      beginSignInPreview,
      restoreSession,
      session,
      signOutPreview,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
