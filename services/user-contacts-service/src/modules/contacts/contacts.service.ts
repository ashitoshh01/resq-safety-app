import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrustedContact } from './entities/trusted-contact.entity';

@Injectable()
export class ContactsService {
  constructor(
    @InjectRepository(TrustedContact)
    private readonly contactRepository: Repository<TrustedContact>,
  ) {}

  async getContacts(userId: string): Promise<TrustedContact[]> {
    return this.contactRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async createContact(
    userId: string,
    data: {
      contactName: string;
      relationship: string;
      phoneNumber: string;
      countryCode: string;
      accessLevel?: string;
    },
  ): Promise<TrustedContact> {
    const contact = this.contactRepository.create({
      userId,
      contactName: data.contactName,
      relationship: data.relationship,
      phoneNumber: `${data.countryCode}${data.phoneNumber}`,
      accessLevel: data.accessLevel || 'full',
      inviteStatus: 'pending',
    });
    return this.contactRepository.save(contact);
  }

  async updateContact(
    userId: string,
    contactId: string,
    updates: { contactName?: string; relationship?: string; accessLevel?: string },
  ): Promise<TrustedContact> {
    const contact = await this.contactRepository.findOne({
      where: { id: contactId, userId },
    });
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    if (updates.contactName !== undefined) contact.contactName = updates.contactName;
    if (updates.relationship !== undefined) contact.relationship = updates.relationship;
    if (updates.accessLevel !== undefined) contact.accessLevel = updates.accessLevel;

    return this.contactRepository.save(contact);
  }

  async deleteContact(userId: string, contactId: string): Promise<void> {
    const contact = await this.contactRepository.findOne({
      where: { id: contactId, userId },
    });
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }
    await this.contactRepository.remove(contact);
  }
}
