import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { AppModule } from './app.module';
import { env } from './config/env';

export function configureApp(app: NestExpressApplication) {
  app.enableCors({ origin: env.corsOrigins, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // descarta campos que no están en el DTO
      transform: true, // aplica @Type/@Transform de los DTO
    }),
  );
  const uploads = resolve(env.uploadDir);
  mkdirSync(uploads, { recursive: true });
  app.useStaticAssets(uploads, { prefix: '/uploads' });
  app.set('trust proxy', true); // URLs de fotos correctas detrás de un proxy (https)
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { abortOnError: false });
  configureApp(app);
  // 0.0.0.0 => accesible desde el emulador (10.0.2.2) y desde móviles en la misma red
  await app.listen(env.port, '0.0.0.0');
  Logger.log(`API lista en http://localhost:${env.port}  (salud: /health)`, 'Bootstrap');
}

if (require.main === module) {
  bootstrap().catch((err: Error) => {
    Logger.error(err.message, 'Bootstrap');
    if (/ECONNREFUSED|password authentication|does not exist/.test(err.message)) {
      Logger.error('No se pudo conectar a PostgreSQL. ¿Ejecutaste "npm run db:up"? Prueba "npm run doctor".', 'Bootstrap');
    }
    process.exit(1);
  });
}
