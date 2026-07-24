import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from './modules/auth/auth.module';
import { OtpModule } from './modules/otp/otp.module';
import { HealthModule } from './modules/health/health.module';
import { User } from './modules/auth/entities/user.entity';
import { AuthSession } from './modules/auth/entities/auth-session.entity';
import { OtpRecord } from './modules/otp/entities/otp-record.entity';

@Module({
  imports: [
    // Environment config
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),

    // Structured logging via pino — OTPs never logged in plaintext
    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { colorize: true } }
            : undefined,
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        // Redact sensitive fields from logs
        redact: {
          paths: ['req.headers.authorization', 'req.body.otp', 'req.body.refreshToken'],
          censor: '[REDACTED]',
        },
      },
    }),

    // Database — PostgreSQL via TypeORM
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('POSTGRES_HOST', 'localhost'),
        port: configService.get<number>('POSTGRES_PORT', 5432),
        username: configService.get('POSTGRES_USER', 'resq'),
        password: configService.get('POSTGRES_PASSWORD', 'resq_dev_password'),
        database: configService.get('POSTGRES_DB', 'resq'),
        entities: [User, AuthSession, OtpRecord],
        synchronize: false, // Never auto-sync in production — use migrations
        logging: process.env.NODE_ENV !== 'production',
      }),
    }),

    // Rate limiting — prevents OTP spam/brute force
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 60000, // 1 minute window
        limit: 10, // 10 requests per minute
      },
      {
        name: 'long',
        ttl: 3600000, // 1 hour window
        limit: 100, // 100 requests per hour
      },
    ]),

    AuthModule,
    OtpModule,
    HealthModule,
  ],
  providers: [
    // Apply rate limiting globally
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
