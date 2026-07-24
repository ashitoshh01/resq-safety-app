import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  const configService = app.get(ConfigService);
  const logger = app.get(Logger);
  app.useLogger(logger);

  // Global prefix for all routes
  app.setGlobalPrefix('v1');

  // Global validation pipe — enforces class-validator on all DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global exception filter — consistent error envelope
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global response transform — consistent success envelope
  app.useGlobalInterceptors(new TransformInterceptor());

  // CORS — explicitly configured, not wide open
  const corsOrigins = configService.get<string>('CORS_ORIGINS', 'http://localhost:8081');
  app.enableCors({
    origin: corsOrigins.split(',').map((o) => o.trim()),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const port = configService.get<number>('AUTH_SERVICE_PORT', 3001);
  await app.listen(port);
  logger.log(`Auth Service running on port ${port}`);
}

bootstrap();
