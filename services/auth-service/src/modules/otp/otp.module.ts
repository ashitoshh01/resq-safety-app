import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OtpService } from './otp.service';
import { OtpRecord } from './entities/otp-record.entity';
import { SMS_PROVIDER } from './providers/sms-provider.interface';
import { ConsoleSmsSender } from './providers/console-sms.sender';

@Module({
  imports: [TypeOrmModule.forFeature([OtpRecord])],
  providers: [
    OtpService,
    {
      provide: SMS_PROVIDER,
      useClass: ConsoleSmsSender,
      // Extension point: in production, swap to TwilioSmsSender here
    },
  ],
  exports: [OtpService],
})
export class OtpModule {}
