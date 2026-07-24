import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * TrustedContact entity — maps to PRD Section 7 "TrustedContact" model.
 * Stores the user's emergency contacts (My Circle).
 */
@Entity('trusted_contacts')
export class TrustedContact {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index('idx_trusted_contacts_user_id')
  userId: string;

  @Column({ type: 'varchar', length: 100 })
  contactName: string;

  @Column({ type: 'varchar', length: 50 })
  relationship: string;

  @Column({ type: 'varchar', length: 20 })
  phoneNumber: string;

  @Column({ type: 'uuid', nullable: true })
  linkedUserId: string | null;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  inviteStatus: string;

  @Column({ type: 'varchar', length: 20, default: 'full' })
  accessLevel: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
