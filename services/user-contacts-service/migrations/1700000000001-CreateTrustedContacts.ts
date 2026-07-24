import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

/**
 * Create trusted_contacts table — PRD Section 7 "TrustedContact" model.
 */
export class CreateTrustedContacts1700000000001 implements MigrationInterface {
  name = 'CreateTrustedContacts1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'trusted_contacts',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          { name: 'userId', type: 'uuid' },
          { name: 'contactName', type: 'varchar', length: '100' },
          { name: 'relationship', type: 'varchar', length: '50' },
          { name: 'phoneNumber', type: 'varchar', length: '20' },
          { name: 'linkedUserId', type: 'uuid', isNullable: true },
          { name: 'inviteStatus', type: 'varchar', length: '20', default: "'pending'" },
          { name: 'accessLevel', type: 'varchar', length: '20', default: "'full'" },
          { name: 'createdAt', type: 'timestamptz', default: 'NOW()' },
          { name: 'updatedAt', type: 'timestamptz', default: 'NOW()' },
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
      'trusted_contacts',
      new TableIndex({ name: 'idx_trusted_contacts_user_id', columnNames: ['userId'] }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('trusted_contacts', true);
  }
}
