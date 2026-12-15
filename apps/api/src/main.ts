import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { parseEnv } from './config/env.js';
import { originGuard } from './common/security/origin-guard.js';

async function bootstrap() {
  const env = parseEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });

  if (env.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.useBodyParser('json', { limit: '32kb' });
  app.use(cookieParser());
  app.use(originGuard([new URL(env.APP_URL).origin, `http://localhost:${env.API_PORT}`]));
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableShutdownHooks();

  await app.listen(env.API_PORT);
  Logger.log(`API ouvindo na porta ${env.API_PORT}`, 'Bootstrap');
}

void bootstrap();
