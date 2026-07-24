import { Controller, Post, Body, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { RequestOtpDto, VerifyOtpDto, RefreshTokenDto } from './dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * POST /v1/auth/otp/request
   * Request an OTP for phone number authentication.
   * Rate limited: 3 requests per minute to prevent OTP spam.
   */
  @Post('otp/request')
  @Throttle({ short: { limit: 3, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  async requestOtp(@Body() dto: RequestOtpDto) {
    const result = await this.authService.requestOtp(dto.phoneNumber, dto.countryCode);
    return {
      message: 'OTP sent successfully',
      expiresIn: result.expiresIn,
    };
  }

  /**
   * POST /v1/auth/otp/verify
   * Verify OTP and receive auth tokens.
   * Rate limited: 5 requests per minute to prevent brute force.
   */
  @Post('otp/verify')
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body() dto: VerifyOtpDto, @Req() req: Request) {
    const deviceInfo = req.headers['user-agent']?.substring(0, 50) || null;
    const ipAddress = req.ip || null;

    const result = await this.authService.verifyOtpAndLogin(
      dto.phoneNumber,
      dto.countryCode,
      dto.otp,
      deviceInfo || undefined,
      ipAddress || undefined,
    );

    return {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresIn: result.expiresIn,
      user: {
        id: result.user.id,
        phoneNumber: result.user.phoneNumber,
        name: result.user.name,
        email: result.user.email,
      },
      isNewUser: result.isNewUser,
    };
  }

  /**
   * POST /v1/auth/refresh
   * Refresh access token using a valid refresh token.
   * Implements token rotation — old refresh token is invalidated.
   */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    const deviceInfo = req.headers['user-agent']?.substring(0, 50) || null;
    const ipAddress = req.ip || null;

    const tokens = await this.authService.refreshTokens(
      dto.refreshToken,
      deviceInfo || undefined,
      ipAddress || undefined,
    );

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
    };
  }

  /**
   * POST /v1/auth/logout
   * Invalidate session server-side.
   */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Body() dto: RefreshTokenDto) {
    await this.authService.logout(dto.refreshToken);
    return { message: 'Logged out successfully' };
  }
}
