import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { ContactsService } from './contacts.service';
import { CreateContactDto, UpdateContactDto } from './dto/contact.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('contacts')
@UseGuards(JwtAuthGuard)
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  /** GET /v1/contacts — List all trusted contacts */
  @Get()
  async getContacts(@Req() req: Request & { user: { sub: string } }) {
    return this.contactsService.getContacts(req.user.sub);
  }

  /** POST /v1/contacts — Add a trusted contact */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createContact(
    @Req() req: Request & { user: { sub: string } },
    @Body() dto: CreateContactDto,
  ) {
    return this.contactsService.createContact(req.user.sub, dto);
  }

  /** PATCH /v1/contacts/:id — Update a trusted contact */
  @Patch(':id')
  async updateContact(
    @Req() req: Request & { user: { sub: string } },
    @Param('id') contactId: string,
    @Body() dto: UpdateContactDto,
  ) {
    return this.contactsService.updateContact(req.user.sub, contactId, dto);
  }

  /** DELETE /v1/contacts/:id — Remove a trusted contact */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteContact(
    @Req() req: Request & { user: { sub: string } },
    @Param('id') contactId: string,
  ) {
    await this.contactsService.deleteContact(req.user.sub, contactId);
  }
}
