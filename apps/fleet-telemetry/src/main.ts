import { NestFactory } from '@nestjs/core';
import { FleetTelemetryModule } from './app/fleet-telemetry.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(FleetTelemetryModule);
  app.enableCors({ origin: process.env.DASHBOARD_ORIGIN ?? '*' });
  const port = process.env.PORT ?? 3004;
  await app.listen(port);
  Logger.log(`FireShield Fleet Telemetry running on :${port}`);
}

bootstrap();
