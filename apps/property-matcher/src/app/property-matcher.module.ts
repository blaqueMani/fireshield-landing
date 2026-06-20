import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GeofenceService } from './geofence/geofence.service';
import { PropertyScorerService } from './scorer/property-scorer.service';
import { AlertConsumerService } from './alert-consumer.service';
import { MatchPublisherService } from './match-publisher.service';
import { PropertyHealthController } from './health.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [PropertyHealthController],
  providers: [
    GeofenceService,
    PropertyScorerService,
    AlertConsumerService,
    MatchPublisherService,
  ],
})
export class PropertyMatcherModule {}
