import './polyfills';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { montarOrigensPermitidas, verificarOrigem } from './cors-origin';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true, // necessário para validar a assinatura do webhook do Resend
  });
  app.set('trust proxy', 1);
  // Formulários completos e PDFs em base64 ultrapassam facilmente o padrão de 100 KB.
  // O teto continua limitado para evitar consumo irrestrito de memória.
  app.useBodyParser('json', { limit: '20mb' });
  app.useBodyParser('urlencoded', { limit: '20mb', extended: true });

  // Habilitar CORS para o frontend (dev e produção)
  app.enableCors({
    origin: verificarOrigem(montarOrigensPermitidas(process.env)),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Save-Source'],
  });

  // Validação global de DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.PORT || 3001;
  await app.listen(port, '0.0.0.0'); // Bind em todas interfaces para deploy

  console.log(`🚀 Backend rodando na porta ${port}`);
}
void bootstrap();
