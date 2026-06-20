import { NestFactory } from '@nestjs/core';
import { PropertyMatcherModule } from './app/property-matcher.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(PropertyMatcherModule);
  const port = process.env.PORT ?? 3002;
  await app.listen(port);
  Logger.log(`FireShield Property Matcher running on :${port}`);
}

bootstrap();
