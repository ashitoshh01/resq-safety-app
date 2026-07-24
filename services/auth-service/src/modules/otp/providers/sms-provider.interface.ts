/**
 * SMS Provider Interface — abstraction layer for SMS delivery.
 * In dev mode: ConsoleSmsSender logs OTP to console.
 * In production: swap in TwilioSmsSender without refactoring.
 *
 * Extension point for Phase 2+ Twilio integration (PRD Section 4.10).
 */
export interface SmsProvider {
  sendOtp(phoneNumber: string, otp: string): Promise<void>;
}

export const SMS_PROVIDER = 'SMS_PROVIDER';
