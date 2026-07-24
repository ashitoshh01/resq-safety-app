import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { TrustedContact } from './entities/trusted-contact.entity';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Module({
  imports: [TypeOrmModule.forFeature([TrustedContact]), JwtModule.register({})],
  controllers: [ContactsController],
  providers: [ContactsService, JwtAuthGuard],
  exports: [ContactsService],
})
export class ContactsModule {}
