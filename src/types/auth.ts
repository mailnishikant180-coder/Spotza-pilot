/**
 * Placeholder authentication state types prepared for Structure 07 integration.
 * No real tokens, passwords, OTP flows, or persistent browser credentials are stored here.
 */
export type AuthEntryStatus = 'loading' | 'unauthenticated' | 'authenticated';

export interface PlaceholderCustomerSession {
  customerId: string;
  displayName: string;
  emailPlaceholder: string;
  /**
   * Explicitly marks this session as a Structure 03 frontend preview placeholder
   * until real backend session validation is connected in Structure 07.
   */
  isPlaceholderSession: true;
  sessionKind: 'returning-preview';
}

export interface Structure07AuthAdapter {
  /**
   * Future hook for validating an active backend session on app launch
   * so returning customers are not prompted to sign in repeatedly.
   */
  restoreSession: () => Promise<PlaceholderCustomerSession | null>;
  /**
   * Future hook for redirecting unauthenticated customers to Sign In / Create Account.
   */
  beginSignInPreview: () => void;
  /**
   * Future hook for clearing verified session tokens on explicit sign out.
   */
  signOutPreview: () => void;
}
