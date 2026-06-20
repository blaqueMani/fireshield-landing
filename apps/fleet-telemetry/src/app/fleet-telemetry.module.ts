import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { FlightHubService } from './flighthub/flighthub.service';
import { TelemetryStoreService } from './store/telemetry-store.service';
import { TelemetrySseController } from './sse.controller';
import { FleetHealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
  ],
  controllers: [TelemetrySseController, FleetHealthController],
  providers: [FlightHubService, TelemetryStoreService],
})
export class FleetTelemetryModule {}
