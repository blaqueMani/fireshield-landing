import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MatchConsumerService } from './match-consumer.service';
import { CrewSelectorService } from './selector/crew-selector.service';
import { DispatchService } from './dispatch.service';
import { NotifierService } from './notifier/notifier.service';
import { DispatchHealthController } from './health.controller';
import { OpsApiController } from './ops-api.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [DispatchHealthController, OpsApiController],
  providers: [
    MatchConsumerService,
    CrewSelectorService,
    DispatchService,
    NotifierService,
  ],
})
export class DispatchEngineModule {}
