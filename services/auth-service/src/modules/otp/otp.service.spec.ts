import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { OtpService } from './otp.service';
import { OtpRecord } from './entities/otp-record.entity';
import { SMS_PROVIDER } from './providers/sms-provider.interface';

describe('OtpService', () => {
  let service: OtpService;
  let mockOtpRepository: Record<string, jest.Mock>;
  let mockSmsProvider: { sendOtp: jest.Mock };

  beforeEach(async () => {
    mockOtpRepository = {
      findOne: jest.fn(),
      save: jest.fn().mockImplementation((data) => Promise.resolve({ id: 'test-id', ...data })),
      create: jest.fn().mockImplementation((data) => data),
    };

    mockSmsProvider = {
      sendOtp: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OtpService,
        { provide: getRepositoryToken(OtpRecord), useValue: mockOtpRepository },
        { provide: SMS_PROVIDER, useValue: mockSmsProvider },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue: unknown) => {
              const config: Record<string, unknown> = {
                OTP_EXPIRY_SECONDS: 300,
                OTP_COOLDOWN_SECONDS: 60,
              };
              return config[key] ?? defaultValue;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<OtpService>(OtpService);
  });

  describe('requestOtp', () => {
    it('should generate and send an OTP for a new phone number', async () => {
      mockOtpRepository.findOne.mockResolvedValue(null);

      const result = await service.requestOtp('+919876543210');

      expect(result).toHaveProperty('expiresIn', 300);
      expect(mockSmsProvider.sendOtp).toHaveBeenCalledTimes(1);
      expect(mockSmsProvider.sendOtp).toHaveBeenCalledWith(
        '+919876543210',
        expect.stringMatching(/^\d{6}$/),
      );
      expect(mockOtpRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          phoneNumber: '+919876543210',
          isUsed: false,
          attempts: 0,
          maxAttempts: 5,
        }),
      );
    });

    it('should store hashed OTP, not plaintext', async () => {
      mockOtpRepository.findOne.mockResolvedValue(null);

      await service.requestOtp('+919876543210');

      const savedRecord = mockOtpRepository.save.mock.calls[0][0];
      // The otpHash should be a bcrypt hash, not a 6-digit plaintext
      expect(savedRecord.otpHash).toBeDefined();
      expect(savedRecord.otpHash.length).toBeGreaterThan(10);
      expect(savedRecord.otpHash).not.toMatch(/^\d{6}$/);
    });

    it('should throw if OTP was requested recently (cooldown)', async () => {
      mockOtpRepository.findOne.mockResolvedValue({
        id: 'existing',
        phoneNumber: '+919876543210',
        createdAt: new Date(), // Just created
        isUsed: false,
      });

      await expect(service.requestOtp('+919876543210')).rejects.toThrow(BadRequestException);
      expect(mockSmsProvider.sendOtp).not.toHaveBeenCalled();
    });
  });

  describe('verifyOtp', () => {
    it('should verify a valid OTP', async () => {
      const otp = '123456';
      const otpHash = await bcrypt.hash(otp, 10);

      mockOtpRepository.findOne.mockResolvedValue({
        id: 'test-id',
        phoneNumber: '+919876543210',
        otpHash,
        expiresAt: new Date(Date.now() + 300000),
        isUsed: false,
        attempts: 0,
        maxAttempts: 5,
      });

      const result = await service.verifyOtp('+919876543210', otp);

      expect(result).toBe(true);
      expect(mockOtpRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ isUsed: true }),
      );
    });

    it('should reject an invalid OTP and track attempts', async () => {
      const otpHash = await bcrypt.hash('123456', 10);

      mockOtpRepository.findOne.mockResolvedValue({
        id: 'test-id',
        phoneNumber: '+919876543210',
        otpHash,
        expiresAt: new Date(Date.now() + 300000),
        isUsed: false,
        attempts: 0,
        maxAttempts: 5,
      });

      await expect(service.verifyOtp('+919876543210', '999999')).rejects.toThrow(
        BadRequestException,
      );

      expect(mockOtpRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ attempts: 1 }),
      );
    });

    it('should reject if max attempts exceeded', async () => {
      const otpHash = await bcrypt.hash('123456', 10);

      mockOtpRepository.findOne.mockResolvedValue({
        id: 'test-id',
        phoneNumber: '+919876543210',
        otpHash,
        expiresAt: new Date(Date.now() + 300000),
        isUsed: false,
        attempts: 5,
        maxAttempts: 5,
      });

      await expect(service.verifyOtp('+919876543210', '123456')).rejects.toThrow(
        'Maximum verification attempts exceeded',
      );
    });

    it('should throw if no valid OTP exists', async () => {
      mockOtpRepository.findOne.mockResolvedValue(null);

      await expect(service.verifyOtp('+919876543210', '123456')).rejects.toThrow(
        'No valid OTP found',
      );
    });
  });
});
