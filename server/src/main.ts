import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { createOriginMiddleware } from './common/middleware/origin.middleware.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const trustedOrigin = config.getOrThrow<string>('WEB_ORIGIN');

  app.use(helmet());
  app.use(cookieParser());
  app.use(createOriginMiddleware(trustedOrigin));

  app.enableCors({
    origin: new URL(trustedOrigin).origin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  });

  app.enableShutdownHooks();

  await app.listen(config.getOrThrow<number>('PORT'));
}

await bootstrap();
