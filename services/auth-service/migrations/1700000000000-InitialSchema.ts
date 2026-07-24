import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

/**
 * Initial migration — creates users, auth_sessions, and otp_records tables.
 * Maps to PRD Section 7 data models (User, AuthSession).
 */
export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable uuid-ossp extension for UUID generation
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

    // Enable PostGIS extension (ready for future geo features)
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "postgis"');

    // Users table
    await queryRunner.createTable(
      new Table({
        name: 'users',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'phoneNumber',
            type: 'varchar',
            length: '20',
            isUnique: true,
          },
          {
            name: 'name',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'email',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'countryCode',
            type: 'varchar',
            length: '10',
            default: "'+91'",
          },
          {
            name: 'createdAt',
            type: 'timestamptz',
            default: 'NOW()',
          },
          {
            name: 'updatedAt',
            type: 'timestamptz',
            default: 'NOW()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'users',
      new TableIndex({ name: 'idx_users_phone_number', columnNames: ['phoneNumber'] }),
    );

    // Auth sessions table
    await queryRunner.createTable(
      new Table({
        name: 'auth_sessions',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'userId',
            type: 'uuid',
          },
          {
            name: 'refreshTokenHash',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'deviceInfo',
            type: 'varchar',
            length: '50',
            isNullable: true,
          },
          {
            name: 'ipAddress',
            type: 'inet',
            isNullable: true,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
          },
          {
            name: 'isRotated',
            type: 'boolean',
            default: false,
          },
          {
            name: 'expiresAt',
            type: 'timestamptz',
          },
          {
            name: 'createdAt',
            type: 'timestamptz',
            default: 'NOW()',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['userId'],
            referencedTableName: 'users',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'auth_sessions',
      new TableIndex({
        name: 'idx_auth_sessions_user_id',
        columnNames: ['userId'],
      }),
    );

    // OTP records table
    await queryRunner.createTable(
      new Table({
        name: 'otp_records',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'phoneNumber',
            type: 'varchar',
            length: '20',
          },
          {
            name: 'otpHash',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'expiresAt',
            type: 'timestamptz',
          },
          {
            name: 'isUsed',
            type: 'boolean',
            default: false,
          },
          {
            name: 'attempts',
            type: 'int',
            default: 0,
          },
          {
            name: 'maxAttempts',
            type: 'int',
            default: 5,
          },
          {
            name: 'createdAt',
            type: 'timestamptz',
            default: 'NOW()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'otp_records',
      new TableIndex({
        name: 'idx_otp_records_phone_number',
        columnNames: ['phoneNumber'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('otp_records', true);
    await queryRunner.dropTable('auth_sessions', true);
    await queryRunner.dropTable('users', true);
  }
}
