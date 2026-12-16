import { describe, expect, it } from 'bun:test';
import {
  SUPPORTED_DIAL_CODES,
  formatToE164,
  getChannelCapability,
  isValidLoginOtpCode,
  isValidPhoneNumber,
  requestLoginOtp,
  verifyLoginOtp,
} from '../src/services/auth/authDeliveryService';

describe('SPOTZA Passwordless OTP Authentication & Channel Controls', () => {
  it('strictly validates 6-digit numeric login OTPs and isolates from 4-digit parking OTPs', () => {
    // Valid 6-digit login OTPs
    expect(isValidLoginOtpCode('123456')).toBe(true);
    expect(isValidLoginOtpCode('000000')).toBe(true);
    expect(isValidLoginOtpCode('987654')).toBe(true);
    expect(isValidLoginOtpCode(' 654321 ')).toBe(true); // trims whitespace

    // 4-digit parking entry/exit OTPs MUST be rejected by account login validator
    expect(isValidLoginOtpCode('1234')).toBe(false);
    expect(isValidLoginOtpCode('9999')).toBe(false);
    expect(isValidLoginOtpCode('0123')).toBe(false);

    // Invalid formats
    expect(isValidLoginOtpCode('12345')).toBe(false); // 5 digits
    expect(isValidLoginOtpCode('1234567')).toBe(false); // 7 digits
    expect(isValidLoginOtpCode('12a456')).toBe(false); // alphanumeric
    expect(isValidLoginOtpCode('abcdef')).toBe(false);
    expect(isValidLoginOtpCode('')).toBe(false);
    expect(isValidLoginOtpCode('12 456')).toBe(false);
  });

  it('validates phone numbers and formats E.164 international numbers correctly', () => {
    expect(isValidPhoneNumber('9876543210')).toBe(true);
    expect(isValidPhoneNumber('98765 43210')).toBe(true); // strips non-digits
    expect(isValidPhoneNumber('(555) 019-2834')).toBe(true);
    expect(isValidPhoneNumber('123')).toBe(false); // too short
    expect(isValidPhoneNumber('123456789012345678')).toBe(false); // too long (>15 digits)

    expect(formatToE164('+91', '9876543210')).toBe('+919876543210');
    expect(formatToE164('91', '9876543210')).toBe('+919876543210'); // handles missing plus
    expect(formatToE164('+1', '(555) 234-5678')).toBe('+15552345678');
  });

  it('provides supported dial codes with India (+91) as default option', () => {
    expect(SUPPORTED_DIAL_CODES.length).toBeGreaterThan(4);
    const defaultIndia = SUPPORTED_DIAL_CODES[0];
    expect(defaultIndia.code).toBe('+91');
    expect(defaultIndia.name).toBe('India');
    expect(defaultIndia.flag).toBe('🇮🇳');
  });

  it('enforces cost-conscious pilot policies: email active, SMS and WhatsApp prepared but deactivated', () => {
    const emailCap = getChannelCapability('email');
    expect(emailCap.status).toBe('enabled');
    expect(emailCap.isActivated).toBe(true);

    const smsCap = getChannelCapability('sms');
    expect(smsCap.status).toBe('prepared_not_activated');
    expect(smsCap.isActivated).toBe(false);
    expect(smsCap.statusDescription).toContain('deactivated during the initial pilot phase');

    const waCap = getChannelCapability('whatsapp');
    expect(waCap.status).toBe('prepared_not_activated');
    expect(waCap.isActivated).toBe(false);
    expect(waCap.statusDescription).toContain('prepared');
  });

  it('rejects SMS OTP dispatch with FEATURE_DISABLED without incurring carrier charges', async () => {
    const result = await requestLoginOtp({
      channel: 'sms',
      countryCode: '+91',
      phone: '9876543210',
      sendViaWhatsApp: false,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('FEATURE_DISABLED');
      expect(result.error.message).toContain('deactivated to eliminate third-party messaging charges');
    }
  });

  it('rejects WhatsApp OTP dispatch with FEATURE_DISABLED without incurring carrier charges', async () => {
    const result = await requestLoginOtp({
      channel: 'sms',
      countryCode: '+91',
      phone: '9876543210',
      sendViaWhatsApp: true,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('FEATURE_DISABLED');
      expect(result.error.message).toContain('WhatsApp OTP');
    }
  });

  it('validates input parameters before any dispatch', async () => {
    // Bad email
    const emailResult = await requestLoginOtp({
      channel: 'email',
      email: 'not-an-email',
    });
    expect(emailResult.ok).toBe(false);
    if (!emailResult.ok) {
      expect(emailResult.error.code).toBe('VALIDATION_ERROR');
    }

    // Bad phone
    const phoneResult = await requestLoginOtp({
      channel: 'sms',
      phone: '12',
    });
    expect(phoneResult.ok).toBe(false);
    if (!phoneResult.ok) {
      expect(phoneResult.error.code).toBe('VALIDATION_ERROR');
    }

    // Invalid verification token format (e.g. 4-digit code supplied to 6-digit login)
    const verifyResult = await verifyLoginOtp({
      channel: 'email',
      identifier: 'test@example.com',
      token: '1234', // 4 digits instead of 6
    });
    expect(verifyResult.ok).toBe(false);
    if (!verifyResult.ok) {
      expect(verifyResult.error.code).toBe('VALIDATION_ERROR');
      expect(verifyResult.error.message).toContain('6-digit');
    }
  });

  it('enforces strict architectural separation between 6-digit Login OTP and 4-digit Parking OTP', () => {
    // Architectural check: Parking gatekeeper verification functions require 4 digits
    const parkingGateCode = '4821';
    const loginAuthCode = '749201';

    // Verify lengths
    expect(parkingGateCode.length).toBe(4);
    expect(loginAuthCode.length).toBe(6);

    // Login validator must accept login code and reject parking code
    expect(isValidLoginOtpCode(loginAuthCode)).toBe(true);
    expect(isValidLoginOtpCode(parkingGateCode)).toBe(false);

    // Simulated parking OTP validator (4 digits)
    const isValidParkingOtp = (code: string) => /^\d{4}$/.test(code.trim());
    expect(isValidParkingOtp(parkingGateCode)).toBe(true);
    expect(isValidParkingOtp(loginAuthCode)).toBe(false);
  });
});
