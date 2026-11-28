import { NestFactory, Reflector } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import {
  ClassSerializerInterceptor,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import type { IncomingMessage } from 'http';
import { AppModule } from './app.module';

type RequestWithUrl = IncomingMessage & { originalUrl?: string };

const INGEST_PATH = /\/ingest\/[^/?]+\/?(\?.*)?$/;
const JSON_TYPE = /^application\/([\w.+-]+\+)?json/i;
const FORM_TYPE = /^application\/x-www-form-urlencoded/i;

const isIngest = (req: RequestWithUrl) =>
  INGEST_PATH.test(req.originalUrl ?? req.url ?? '');

const hasType = (req: RequestWithUrl, pattern: RegExp) =>
  pattern.test(String(req.headers['content-type'] ?? ''));

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });

  const trustProxy = process.env.TRUST_PROXY;
  if (trustProxy) {
    app.set(
      'trust proxy',
      Number.isNaN(Number(trustProxy)) ? trustProxy : Number(trustProxy),
    );
  }

  app.useBodyParser('json', {
    limit: '1mb',
    type: (req: RequestWithUrl) => !isIngest(req) && hasType(req, JSON_TYPE),
  });
  app.useBodyParser('urlencoded', {
    extended: true,
    limit: '1mb',
    type: (req: RequestWithUrl) => !isIngest(req) && hasType(req, FORM_TYPE),
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  app.setGlobalPrefix(String(process.env.API_PREFIX));
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: process.env.API_VERSION,
  });

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}

bootstrap();
