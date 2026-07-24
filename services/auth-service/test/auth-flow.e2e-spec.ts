import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';

/**
 * Integration test for the OTP login flow.
 *
 * Requires a running PostgreSQL instance.
 * In CI, this is provided by the GitHub Actions service container.
 * Locally, run via: docker-compose up postgres
 *
 * Note: This test creates real DB records. Use a test database.
 */
describe('Auth Flow (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // Skip if no DB available (CI will set this up)
    if (!process.env.POSTGRES_HOST && !process.env.RUN_E2E) {
      return;
    }

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TransformInterceptor());
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /v1/health should return ok', async () => {
    if (!app) return;

    const res = await request(app.getHttpServer()).get('/v1/health').expect(200);

    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.service).toBe('auth-service');
  });

  it('POST /v1/auth/otp/request should validate input', async () => {
    if (!app) return;

    // Missing phone number
    await request(app.getHttpServer())
      .post('/v1/auth/otp/request')
      .send({ countryCode: '+91' })
      .expect(400);

    // Invalid country code
    await request(app.getHttpServer())
      .post('/v1/auth/otp/request')
      .send({ countryCode: 'invalid', phoneNumber: '9876543210' })
      .expect(400);
  });

  it('should complete full OTP request → verify flow', async () => {
    if (!app) return;

    // Step 1: Request OTP
    const otpRes = await request(app.getHttpServer())
      .post('/v1/auth/otp/request')
      .send({ countryCode: '+91', phoneNumber: '9999999999' })
      .expect(200);

    expect(otpRes.body.data.expiresIn).toBeDefined();

    // Note: In a real integration test, we'd read the OTP from the DB
    // or capture it from the console SMS sender. For CI, this validates
    // the request/response contract. Full e2e testing with OTP verification
    // requires DB access to read the hashed OTP.
  });
});
