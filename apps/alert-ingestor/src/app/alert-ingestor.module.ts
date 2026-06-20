import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { FirmsIngestorService } from './firms/firms-ingestor.service';
import { SawsIngestorService } from './saws/saws-ingestor.service';
import { AlertPublisherService } from './publisher/alert-publisher.service';
import { AlertHealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
  ],
  controllers: [AlertHealthController],
  providers: [FirmsIngestorService, SawsIngestorService, AlertPublisherService],
})
export class AlertIngestorModule {}
