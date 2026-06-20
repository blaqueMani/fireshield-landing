import { NestFactory } from '@nestjs/core';
import { DispatchEngineModule } from './app/dispatch-engine.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(DispatchEngineModule);
  const port = process.env.PORT ?? 3003;
  await app.listen(port);
  Logger.log(`FireShield Dispatch Engine running on :${port}`);
}

bootstrap();
