import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DEMO_PRIMARY_ACCOUNT_ID,
  PLACEHOLDER_BUSINESS_PROFILE,
  PLACEHOLDER_CUSTOMER_PROFILE,
  PLACEHOLDER_OWNER_PROFILE,
  PLACEHOLDER_USER_ACCOUNT,
  PlaceholderAuthService,
} from '@/src/services/authService';
import type {
  AccountSessionState,
  AuthEntryStatus,
  BusinessProfile,
  CustomerProfile,
  OwnerProfile,
  UserAccount,
  UserRole,
} from '@/src/types/account';
import type { Structure07AuthService } from '@/src/types/auth';

const PREVIEW_AUTH_STATUS_KEY = 'spotza_preview_auth_status';

function readSessionPreviewAuthStatus(): AuthEntryStatus {
  try {
    const raw = window.sessionStorage.getItem(PREVIEW_AUTH_STATUS_KEY);
    if (
      raw === 'logged-out' ||
      raw === 'expired' ||
      raw === 'new-customer' ||
      raw === 'authenticated'
    ) {
      return raw;
    }
    return 'authenticated';
  } catch {
    return 'authenticated';
  }
}

export interface AuthContextValue {
  authStatus: AuthEntryStatus;
  isAuthenticated: boolean;
  account: UserAccount | null;
  customerProfile: CustomerProfile | null;
  ownerProfile: OwnerProfile | null;
  businessProfile: BusinessProfile | null;
  enabledRoles: readonly UserRole[];
  pendingRoleRequests: readonly UserRole[];
  sessionState: AccountSessionState;
  authService: Structure07AuthService;
  restoreSessionPreview: () => void;
  signOutPreview: () => void;
  setAuthEntryPreviewStatus: (status: AuthEntryStatus) => void;
  requestRoleActivation: (role: UserRole) => void;
  toggleRoleEnabledPreview: (role: UserRole, enabled: boolean) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authStatus, setAuthStatus] = useState<AuthEntryStatus>(() =>
    readSessionPreviewAuthStatus()
  );
  const [enabledRoles, setEnabledRoles] = useState<UserRole[]>([
    'driver',
    'individual-owner',
    'business-partner',
  ]);
  const [pendingRoleRequests, setPendingRoleRequests] = useState<UserRole[]>(
    []
  );

  const persistPreviewStatus = useCallback((status: AuthEntryStatus) => {
    setAuthStatus(status);
    try {
      window.sessionStorage.setItem(PREVIEW_AUTH_STATUS_KEY, status);
    } catch {
      /* Ignore storage restrictions */
    }
  }, []);

  const restoreSessionPreview = useCallback(() => {
    persistPreviewStatus('authenticated');
  }, [persistPreviewStatus]);

  const signOutPreview = useCallback(() => {
    persistPreviewStatus('logged-out');
  }, [persistPreviewStatus]);

  const setAuthEntryPreviewStatus = useCallback(
    (status: AuthEntryStatus) => {
      persistPreviewStatus(status);
    },
    [persistPreviewStatus]
  );

  const requestRoleActivation = useCallback((role: UserRole) => {
    setPendingRoleRequests((prev) =>
      prev.includes(role) ? prev : [...prev, role]
    );
  }, []);

  const toggleRoleEnabledPreview = useCallback(
    (role: UserRole, enabled: boolean) => {
      setEnabledRoles((prev) => {
        if (enabled) {
          return prev.includes(role) ? prev : [...prev, role];
        }
        if (role === 'driver') {
          return prev;
        }
        return prev.filter((item) => item !== role);
      });
      if (enabled) {
        setPendingRoleRequests((prev) => prev.filter((item) => item !== role));
      }
    },
    []
  );

  const isAuthenticated = authStatus === 'authenticated';

  const sessionState = useMemo<AccountSessionState>(
    () => ({
      status: authStatus,
      accountId: isAuthenticated ? DEMO_PRIMARY_ACCOUNT_ID : null,
      enabledRoles: isAuthenticated ? enabledRoles : [],
      pendingRoleRequests,
      activeRole: 'driver',
      isPlaceholderSession: true,
    }),
    [authStatus, enabledRoles, isAuthenticated, pendingRoleRequests]
  );

  const authServiceRef = useRef<PlaceholderAuthService | null>(null);
  if (!authServiceRef.current) {
    authServiceRef.current = new PlaceholderAuthService(sessionState);
  } else {
    authServiceRef.current.syncState(sessionState);
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      authStatus,
      isAuthenticated,
      account: isAuthenticated ? PLACEHOLDER_USER_ACCOUNT : null,
      customerProfile: isAuthenticated ? PLACEHOLDER_CUSTOMER_PROFILE : null,
      ownerProfile: isAuthenticated ? PLACEHOLDER_OWNER_PROFILE : null,
      businessProfile: isAuthenticated ? PLACEHOLDER_BUSINESS_PROFILE : null,
      enabledRoles: isAuthenticated ? enabledRoles : [],
      pendingRoleRequests,
      sessionState,
      authService: authServiceRef.current!,
      restoreSessionPreview,
      signOutPreview,
      setAuthEntryPreviewStatus,
      requestRoleActivation,
      toggleRoleEnabledPreview,
    }),
    [
      authStatus,
      enabledRoles,
      isAuthenticated,
      pendingRoleRequests,
      requestRoleActivation,
      restoreSessionPreview,
      sessionState,
      setAuthEntryPreviewStatus,
      signOutPreview,
      toggleRoleEnabledPreview,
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
