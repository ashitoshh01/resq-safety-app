import { Injectable, Logger } from '@nestjs/common';
import { SmsProvider } from './sms-provider.interface';

/**
 * Console SMS sender — dev-mode OTP delivery.
 * Logs the OTP to console with a clear visual marker.
 * In production, replace with TwilioSmsSender (same interface).
 */
@Injectable()
export class ConsoleSmsSender implements SmsProvider {
  private readonly logger = new Logger(ConsoleSmsSender.name);

  async sendOtp(phoneNumber: string, otp: string): Promise<void> {
    // Intentionally logging OTP in dev mode only — this is the dev sender
    this.logger.warn(
      `\n` +
        `╔══════════════════════════════════════════╗\n` +
        `║  [DEV] OTP for ${phoneNumber}            \n` +
        `║  Code: ${otp}                            \n` +
        `║  (This would be sent via SMS in prod)    \n` +
        `╚══════════════════════════════════════════╝`,
    );
  }
}
