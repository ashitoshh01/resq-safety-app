import { DataSource } from 'typeorm';
import { config } from 'dotenv';

// Load env from service root or monorepo root
config({ path: '.env' });
config({ path: '../../.env' });

export default new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
  username: process.env.POSTGRES_USER || 'resq',
  password: process.env.POSTGRES_PASSWORD || 'resq_dev_password',
  database: process.env.POSTGRES_DB || 'resq',
  entities: ['src/**/*.entity.ts'],
  migrations: ['migrations/*.ts'],
  synchronize: false,
});
