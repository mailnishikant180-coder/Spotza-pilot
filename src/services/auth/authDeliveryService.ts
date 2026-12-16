import {
  sendEmailOtpOrMagicLink,
  verifyEmailOtpCode,
  type AuthSessionResult,
} from './supabaseAuthService';
import {
  createValidationError,
  failResult,
  okResult,
  type ServiceResult,
} from '../supabase/serviceUtils';

export type AuthDeliveryChannel = 'email' | 'sms' | 'whatsapp';

export type DeliveryChannelStatus = 'enabled' | 'prepared_not_activated';

export interface ChannelCapability {
  channel: AuthDeliveryChannel;
  displayName: string;
  status: DeliveryChannelStatus;
  isActivated: boolean;
  statusDescription: string;
}

export interface CountryDialOption {
  code: string;
  name: string;
  flag: string;
}

export const SUPPORTED_DIAL_CODES: readonly CountryDialOption[] = [
  { code: '+91', name: 'India', flag: '🇮🇳' },
  { code: '+1', name: 'United States / Canada', flag: '🇺🇸' },
  { code: '+44', name: 'United Kingdom', flag: '🇬🇧' },
  { code: '+971', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: '+65', name: 'Singapore', flag: '🇸🇬' },
  { code: '+61', name: 'Australia', flag: '🇦🇺' },
  { code: '+49', name: 'Germany', flag: '🇩🇪' },
];

export interface LoginOtpRequest {
  channel: AuthDeliveryChannel;
  email?: string;
  countryCode?: string;
  phone?: string;
  sendViaWhatsApp?: boolean;
}

export interface VerifyLoginOtpRequest {
  channel: AuthDeliveryChannel;
  identifier: string; // email or e.164 phone
  token: string;
}

export interface DeliveryOtpResult {
  sent: boolean;
  channel: AuthDeliveryChannel;
  destination: string;
  cooldownSeconds: number;
  message: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIX_DIGIT_LOGIN_OTP_REGEX = /^\d{6}$/;
const DEFAULT_COOLDOWN_SECONDS = 60;

/**
 * Registry of delivery channel readiness for SPOTZA pilot stage.
 * In accordance with cost controls, SMS and WhatsApp channels remain in 'prepared_not_activated'
 * state until carrier provider subscriptions are funded post-revenue.
 */
export const DELIVERY_CHANNEL_CAPABILITIES: Record<
  AuthDeliveryChannel,
  ChannelCapability
> = {
  email: {
    channel: 'email',
    displayName: 'Email OTP',
    status: 'enabled',
    isActivated: true,
    statusDescription:
      'Live passwordless authentication channel via Supabase Auth email delivery.',
  },
  sms: {
    channel: 'sms',
    displayName: 'SMS Phone OTP',
    status: 'prepared_not_activated',
    isActivated: false,
    statusDescription:
      'Phone SMS OTP is architecturally prepared but deactivated during the initial pilot phase to avoid third-party carrier messaging fees.',
  },
  whatsapp: {
    channel: 'whatsapp',
    displayName: 'WhatsApp OTP',
    status: 'prepared_not_activated',
    isActivated: false,
    statusDescription:
      'WhatsApp OTP is architecturally prepared and will be activated alongside commercial business API provider integration post-funding.',
  },
};

/**
 * Returns capability and activation status for an authentication delivery channel.
 */
export function getChannelCapability(
  channel: AuthDeliveryChannel
): ChannelCapability {
  return DELIVERY_CHANNEL_CAPABILITIES[channel];
}

/**
 * Formats a local phone number with its country dial code into E.164 format.
 */
export function formatToE164(countryCode: string, localPhone: string): string {
  const digitsOnly = localPhone.replace(/\D/g, '');
  const cleanCode = countryCode.startsWith('+') ? countryCode : `+${countryCode}`;
  return `${cleanCode}${digitsOnly}`;
}

/**
 * Validates whether a phone number meets international format requirements.
 */
export function isValidPhoneNumber(localPhone: string): boolean {
  const digitsOnly = localPhone.replace(/\D/g, '');
  return digitsOnly.length >= 7 && digitsOnly.length <= 15;
}

/**
 * Validates the 6-digit numeric login OTP constraint.
 * NOTE: Account login uses a 6-digit OTP, strictly distinct from SPOTZA's 4-digit parking entry/exit OTP.
 */
export function isValidLoginOtpCode(code: string): boolean {
  return SIX_DIGIT_LOGIN_OTP_REGEX.test(code.trim());
}

/**
 * Provider-independent request dispatcher for passwordless account login OTPs.
 */
export async function requestLoginOtp(
  request: LoginOtpRequest
): Promise<ServiceResult<DeliveryOtpResult>> {
  const channel = request.channel;

  if (channel === 'email') {
    const rawEmail = request.email?.trim().toLowerCase() ?? '';
    if (!EMAIL_REGEX.test(rawEmail)) {
      return createValidationError<DeliveryOtpResult>(
        'Please enter a valid email address.'
      );
    }

    // Call Supabase passwordless email OTP with user auto-creation enabled
    const res = await sendEmailOtpOrMagicLink({
      email: rawEmail,
      shouldCreateUser: true,
    });

    if (!res.ok) {
      return {
        ok: false,
        source: res.source,
        error: res.error,
      };
    }

    return okResult<DeliveryOtpResult>({
      sent: true,
      channel: 'email',
      destination: rawEmail,
      cooldownSeconds: DEFAULT_COOLDOWN_SECONDS,
      message: `A 6-digit login code has been sent to ${rawEmail}. Please check your inbox or spam folder.`,
    });
  }

  // Phone Channel (SMS or WhatsApp)
  const countryCode = request.countryCode ?? '+91';
  const localPhone = request.phone?.trim() ?? '';

  if (!isValidPhoneNumber(localPhone)) {
    return createValidationError<DeliveryOtpResult>(
      'Please enter a valid mobile phone number.'
    );
  }

  const destinationE164 = formatToE164(countryCode, localPhone);
  const selectedSubChannel = request.sendViaWhatsApp ? 'whatsapp' : 'sms';
  const capability = DELIVERY_CHANNEL_CAPABILITIES[selectedSubChannel];

  // In accordance with cost controls, prevent actual paid API invocation
  return failResult<DeliveryOtpResult>(
    'FEATURE_DISABLED',
    `${capability.displayName} (${destinationE164}) is prepared for future carrier activation and currently deactivated to eliminate third-party messaging charges during the pilot stage. Please use Email OTP for passwordless login.`,
    'unconfigured'
  );
}

/**
 * Validates and executes 6-digit login OTP verification.
 */
export async function verifyLoginOtp(
  request: VerifyLoginOtpRequest
): Promise<ServiceResult<AuthSessionResult>> {
  const cleanToken = request.token.trim();

  if (!isValidLoginOtpCode(cleanToken)) {
    return createValidationError<AuthSessionResult>(
      'Enter the valid 6-digit numeric login code.'
    );
  }

  if (request.channel === 'email') {
    const rawEmail = request.identifier.trim().toLowerCase();
    if (!EMAIL_REGEX.test(rawEmail)) {
      return createValidationError<AuthSessionResult>(
        'Valid email address is required.'
      );
    }

    const res = await verifyEmailOtpCode({
      email: rawEmail,
      token: cleanToken,
    });

    if (!res.ok) {
      return {
        ok: false,
        source: res.source,
        error: {
          code: res.error.code,
          message:
            res.error.message.includes('expired') ||
            res.error.message.includes('invalid')
              ? 'Invalid or expired 6-digit code. Please check your email or request a fresh OTP.'
              : res.error.message,
        },
      };
    }

    return res;
  }

  // Phone verification is not activated in pilot stage
  return failResult<AuthSessionResult>(
    'FEATURE_DISABLED',
    'Phone OTP verification is currently deactivated for pilot cost control.',
    'unconfigured'
  );
}
