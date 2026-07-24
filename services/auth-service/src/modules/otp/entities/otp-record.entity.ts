import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

/**
 * OTP record entity — stores hashed OTPs with expiry for verification.
 * OTPs are NEVER stored in plaintext.
 */
@Entity('otp_records')
export class OtpRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20 })
  @Index('idx_otp_records_phone_number')
  phoneNumber: string;

  /** bcrypt hash of the OTP — plaintext OTP is never persisted */
  @Column({ type: 'varchar', length: 255 })
  otpHash: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'boolean', default: false })
  isUsed: boolean;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  /** Max verification attempts before OTP is invalidated */
  @Column({ type: 'int', default: 5 })
  maxAttempts: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
