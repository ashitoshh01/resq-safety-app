import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { UserModule } from './modules/user/user.module';
import { ContactsModule } from './modules/contacts/contacts.module';
import { HealthModule } from './modules/health/health.module';
import { UserProfile } from './modules/user/entities/user-profile.entity';
import { TrustedContact } from './modules/contacts/entities/trusted-contact.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'] }),

    LoggerModule.forRoot({
      pinoHttp: {
        transport:
          process.env.NODE_ENV !== 'production'
            ? { target: 'pino-pretty', options: { colorize: true } }
            : undefined,
        level: process.env.NODE_ENV !== 'production' ? 'debug' : 'info',
        redact: { paths: ['req.headers.authorization'], censor: '[REDACTED]' },
      },
    }),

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
        entities: [UserProfile, TrustedContact],
        synchronize: false,
        logging: process.env.NODE_ENV !== 'production',
      }),
    }),

    ThrottlerModule.forRoot([{ name: 'default', ttl: 60000, limit: 30 }]),

    UserModule,
    ContactsModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
