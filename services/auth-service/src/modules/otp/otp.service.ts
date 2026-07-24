import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { OtpRecord } from './entities/otp-record.entity';
import { SmsProvider, SMS_PROVIDER } from './providers/sms-provider.interface';
import { Inject } from '@nestjs/common';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly otpExpirySeconds: number;
  private readonly otpCooldownSeconds: number;

  constructor(
    @InjectRepository(OtpRecord)
    private readonly otpRepository: Repository<OtpRecord>,
    @Inject(SMS_PROVIDER)
    private readonly smsProvider: SmsProvider,
    private readonly configService: ConfigService,
  ) {
    this.otpExpirySeconds = this.configService.get<number>('OTP_EXPIRY_SECONDS', 300);
    this.otpCooldownSeconds = this.configService.get<number>('OTP_COOLDOWN_SECONDS', 60);
  }

  /**
   * Generate and send a 6-digit OTP.
   * - Enforces cooldown to prevent spam.
   * - Stores bcrypt hash of OTP, never plaintext.
   */
  async requestOtp(phoneNumber: string): Promise<{ expiresIn: number }> {
    // Check cooldown — prevent OTP spam
    const recentOtp = await this.otpRepository.findOne({
      where: {
        phoneNumber,
        createdAt: MoreThan(new Date(Date.now() - this.otpCooldownSeconds * 1000)),
        isUsed: false,
      },
      order: { createdAt: 'DESC' },
    });

    if (recentOtp) {
      const secondsSinceCreated = Math.floor(
        (Date.now() - recentOtp.createdAt.getTime()) / 1000,
      );
      const remainingCooldown = this.otpCooldownSeconds - secondsSinceCreated;
      throw new BadRequestException(
        `Please wait ${remainingCooldown} seconds before requesting a new OTP`,
      );
    }

    // Generate 6-digit OTP
    const otp = await this.generateOtp();

    // Hash the OTP before storing — never store plaintext
    const salt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(otp, salt);

    // Store hashed OTP with expiry
    const expiresAt = new Date(Date.now() + this.otpExpirySeconds * 1000);
    await this.otpRepository.save({
      phoneNumber,
      otpHash,
      expiresAt,
      isUsed: false,
      attempts: 0,
      maxAttempts: 5,
    });

    // Send OTP via SMS provider (console in dev)
    await this.smsProvider.sendOtp(phoneNumber, otp);

    this.logger.log(`OTP requested for phone ending in ...${phoneNumber.slice(-4)}`);

    return { expiresIn: this.otpExpirySeconds };
  }

  /**
   * Verify OTP against stored hash.
   * - Enforces max attempts.
   * - Marks OTP as used on success.
   */
  async verifyOtp(phoneNumber: string, otp: string): Promise<boolean> {
    const otpRecord = await this.otpRepository.findOne({
      where: {
        phoneNumber,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' },
    });

    if (!otpRecord) {
      throw new BadRequestException('No valid OTP found. Please request a new one.');
    }

    // Check max attempts
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      otpRecord.isUsed = true;
      await this.otpRepository.save(otpRecord);
      throw new BadRequestException('Maximum verification attempts exceeded. Request a new OTP.');
    }

    // Increment attempt counter
    otpRecord.attempts += 1;

    // Verify OTP hash
    const isValid = await bcrypt.compare(otp, otpRecord.otpHash);

    if (!isValid) {
      await this.otpRepository.save(otpRecord);
      const remaining = otpRecord.maxAttempts - otpRecord.attempts;
      throw new BadRequestException(
        `Invalid OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
      );
    }

    // Mark as used
    otpRecord.isUsed = true;
    await this.otpRepository.save(otpRecord);

    this.logger.log(`OTP verified for phone ending in ...${phoneNumber.slice(-4)}`);

    return true;
  }

  /**
   * Generate a cryptographically random 6-digit OTP.
   */
  private async generateOtp(): Promise<string> {
    const { randomInt } = await import('crypto');
    const otp = randomInt(100000, 999999).toString();
    return otp;
  }
}
