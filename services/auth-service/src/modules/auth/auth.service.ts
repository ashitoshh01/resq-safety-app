import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { User } from './entities/user.entity';
import { AuthSession } from './entities/auth-session.entity';
import { OtpService } from '../otp/otp.service';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(AuthSession)
    private readonly sessionRepository: Repository<AuthSession>,
    private readonly otpService: OtpService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Request OTP for phone number.
   * POST /v1/auth/otp/request
   */
  async requestOtp(phoneNumber: string, countryCode: string) {
    const fullPhone = `${countryCode}${phoneNumber}`;
    return this.otpService.requestOtp(fullPhone);
  }

  /**
   * Verify OTP and issue tokens.
   * POST /v1/auth/otp/verify
   * - Creates user if new (signup flow).
   * - Issues JWT access token (short-lived) + refresh token (long-lived).
   */
  async verifyOtpAndLogin(
    phoneNumber: string,
    countryCode: string,
    otp: string,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<TokenPair & { user: User; isNewUser: boolean }> {
    const fullPhone = `${countryCode}${phoneNumber}`;

    // Verify OTP
    await this.otpService.verifyOtp(fullPhone, otp);

    // Find or create user
    let user = await this.userRepository.findOne({
      where: { phoneNumber: fullPhone },
    });

    let isNewUser = false;
    if (!user) {
      user = this.userRepository.create({
        phoneNumber: fullPhone,
        countryCode,
        name: null,
        email: null,
      });
      user = await this.userRepository.save(user);
      isNewUser = true;
      this.logger.log(`New user created: ${user.id}`);
    }

    // Issue tokens
    const tokens = await this.issueTokens(user, deviceInfo, ipAddress);

    return { ...tokens, user, isNewUser };
  }

  /**
   * Refresh access token.
   * POST /v1/auth/refresh
   * - Validates refresh token against stored hash.
   * - Rotates refresh token (old one invalidated).
   * - Implements refresh token reuse detection.
   */
  async refreshTokens(
    refreshToken: string,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<TokenPair> {
    // Find active sessions and check the refresh token hash
    const sessions = await this.sessionRepository.find({
      where: { isActive: true },
      relations: ['user'],
    });

    let matchedSession: AuthSession | null = null;
    for (const session of sessions) {
      const isMatch = await bcrypt.compare(refreshToken, session.refreshTokenHash);
      if (isMatch) {
        matchedSession = session;
        break;
      }
    }

    if (!matchedSession) {
      // Check if this is a rotated (reused) token — potential token theft
      const rotatedSessions = await this.sessionRepository.find({
        where: { isRotated: true },
      });

      for (const rotated of rotatedSessions) {
        const isReused = await bcrypt.compare(refreshToken, rotated.refreshTokenHash);
        if (isReused) {
          // Refresh token reuse detected — invalidate ALL sessions for this user
          this.logger.warn(
            `Refresh token reuse detected for user ${rotated.userId}. Invalidating all sessions.`,
          );
          await this.sessionRepository.update(
            { userId: rotated.userId },
            { isActive: false },
          );
          throw new UnauthorizedException(
            'Session compromised. All sessions have been invalidated. Please log in again.',
          );
        }
      }

      throw new UnauthorizedException('Invalid refresh token');
    }

    // Check expiry
    if (matchedSession.expiresAt < new Date()) {
      matchedSession.isActive = false;
      await this.sessionRepository.save(matchedSession);
      throw new UnauthorizedException('Refresh token expired. Please log in again.');
    }

    // Rotate: mark old session as rotated (keep for reuse detection)
    matchedSession.isActive = false;
    matchedSession.isRotated = true;
    await this.sessionRepository.save(matchedSession);

    // Issue new token pair
    return this.issueTokens(matchedSession.user, deviceInfo, ipAddress);
  }

  /**
   * Logout — invalidate session server-side.
   * POST /v1/auth/logout
   */
  async logout(refreshToken: string): Promise<void> {
    const sessions = await this.sessionRepository.find({
      where: { isActive: true },
    });

    for (const session of sessions) {
      const isMatch = await bcrypt.compare(refreshToken, session.refreshTokenHash);
      if (isMatch) {
        session.isActive = false;
        await this.sessionRepository.save(session);
        this.logger.log(`Session ${session.id} invalidated (logout)`);
        return;
      }
    }

    // If token doesn't match any active session, silently succeed
    // (idempotent logout — don't reveal session state to potential attacker)
  }

  /**
   * Get user by ID.
   */
  async getUserById(userId: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id: userId } });
  }

  /**
   * Issue JWT access token + refresh token, store refresh token hash in DB.
   */
  private async issueTokens(
    user: User,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<TokenPair> {
    const accessExpiry = this.configService.get('JWT_ACCESS_EXPIRY', '15m');
    const refreshExpiry = this.configService.get('JWT_REFRESH_EXPIRY', '30d');
    const accessSecret = this.configService.get('JWT_ACCESS_SECRET', 'dev_access_secret');

    // Access token
    const accessToken = this.jwtService.sign(
      { sub: user.id, phone: user.phoneNumber },
      { secret: accessSecret, expiresIn: accessExpiry },
    );

    // Refresh token — a random UUID used as the token value
    const refreshToken = uuidv4();
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

    // Calculate expiry date
    const expiresAt = this.calculateExpiry(refreshExpiry);

    // Store session
    await this.sessionRepository.save({
      userId: user.id,
      refreshTokenHash,
      deviceInfo: deviceInfo || null,
      ipAddress: ipAddress || null,
      isActive: true,
      expiresAt,
    });

    // Parse access token expiry for response
    const decoded = this.jwtService.decode(accessToken) as { exp: number; iat: number };
    const expiresIn = decoded.exp - decoded.iat;

    return { accessToken, refreshToken, expiresIn };
  }

  /**
   * Parse duration string (e.g., '30d', '15m') to a Date.
   */
  private calculateExpiry(duration: string): Date {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) {
      return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // Default 30 days
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return new Date(Date.now() + value * multipliers[unit]);
  }
}
