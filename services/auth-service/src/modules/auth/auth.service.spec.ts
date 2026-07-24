import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { User } from './entities/user.entity';
import { AuthSession } from './entities/auth-session.entity';
import { OtpService } from '../otp/otp.service';

describe('AuthService', () => {
  let service: AuthService;
  let mockUserRepo: Record<string, jest.Mock>;
  let mockSessionRepo: Record<string, jest.Mock>;
  let mockOtpService: Record<string, jest.Mock>;
  let mockJwtService: Record<string, jest.Mock>;

  beforeEach(async () => {
    mockUserRepo = {
      findOne: jest.fn(),
      create: jest.fn().mockImplementation((data) => ({ id: 'user-uuid', ...data })),
      save: jest.fn().mockImplementation((data) => Promise.resolve(data)),
    };

    mockSessionRepo = {
      find: jest.fn().mockResolvedValue([]),
      save: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
    };

    mockOtpService = {
      requestOtp: jest.fn().mockResolvedValue({ expiresIn: 300 }),
      verifyOtp: jest.fn().mockResolvedValue(true),
    };

    mockJwtService = {
      sign: jest.fn().mockReturnValue('mock.jwt.token'),
      decode: jest.fn().mockReturnValue({ exp: 1700000900, iat: 1700000000, sub: 'user-uuid' }),
      verifyAsync: jest.fn().mockResolvedValue({ sub: 'user-uuid', phone: '+919876543210' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: getRepositoryToken(AuthSession), useValue: mockSessionRepo },
        { provide: OtpService, useValue: mockOtpService },
        { provide: JwtService, useValue: mockJwtService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue: unknown) => {
              const config: Record<string, unknown> = {
                JWT_ACCESS_EXPIRY: '15m',
                JWT_REFRESH_EXPIRY: '30d',
                JWT_ACCESS_SECRET: 'test_access_secret',
                JWT_REFRESH_SECRET: 'test_refresh_secret',
              };
              return config[key] ?? defaultValue;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('requestOtp', () => {
    it('should delegate to OtpService with full phone number', async () => {
      const result = await service.requestOtp('9876543210', '+91');

      expect(mockOtpService.requestOtp).toHaveBeenCalledWith('+919876543210');
      expect(result).toEqual({ expiresIn: 300 });
    });
  });

  describe('verifyOtpAndLogin', () => {
    it('should create a new user on first login', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      const result = await service.verifyOtpAndLogin('9876543210', '+91', '123456');

      expect(mockOtpService.verifyOtp).toHaveBeenCalledWith('+919876543210', '123456');
      expect(mockUserRepo.create).toHaveBeenCalled();
      expect(mockUserRepo.save).toHaveBeenCalled();
      expect(result.isNewUser).toBe(true);
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user).toBeDefined();
    });

    it('should return existing user on subsequent login', async () => {
      const existingUser = {
        id: 'existing-user-uuid',
        phoneNumber: '+919876543210',
        name: 'Test User',
        email: null,
        countryCode: '+91',
      };
      mockUserRepo.findOne.mockResolvedValue(existingUser);

      const result = await service.verifyOtpAndLogin('9876543210', '+91', '123456');

      expect(result.isNewUser).toBe(false);
      expect(result.user.id).toBe('existing-user-uuid');
    });
  });

  describe('logout', () => {
    it('should invalidate matching session', async () => {
      const refreshToken = 'test-refresh-token';
      const hash = await bcrypt.hash(refreshToken, 10);

      mockSessionRepo.find.mockResolvedValue([
        {
          id: 'session-1',
          refreshTokenHash: hash,
          isActive: true,
        },
      ]);

      await service.logout(refreshToken);

      expect(mockSessionRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ isActive: false }),
      );
    });

    it('should silently succeed if no matching session (idempotent)', async () => {
      mockSessionRepo.find.mockResolvedValue([]);

      // Should not throw
      await service.logout('nonexistent-token');
    });
  });

  describe('refreshTokens', () => {
    it('should throw UnauthorizedException for invalid refresh token', async () => {
      mockSessionRepo.find.mockResolvedValue([]);

      await expect(service.refreshTokens('invalid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
