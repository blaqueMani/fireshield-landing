import { NestFactory } from '@nestjs/core';
import { AlertIngestorModule } from './app/alert-ingestor.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AlertIngestorModule);
  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  Logger.log(`FireShield Alert Ingestor running on :${port}`);
}

bootstrap();
