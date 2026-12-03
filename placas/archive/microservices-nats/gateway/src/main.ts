import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { RpcToHttpExceptionFilter } from './filters/rpc-to-http.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // CORS habilitado
  app.enableCors({
    origin: ['https://frontend.helmer-pardo.com', 'http://localhost:3000', 'http://localhost:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // quita propiedades extra
      forbidNonWhitelisted: true, // lanza error si llegan props no esperadas
      transform: true, // convierte los tipos (string -> number, etc)
    }),
  );
  app.useGlobalFilters(new RpcToHttpExceptionFilter());
  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Gateway escuchando en http://localhost:${port}`);
}
bootstrap();
