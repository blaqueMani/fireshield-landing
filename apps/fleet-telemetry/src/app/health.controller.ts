import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class FleetHealthController {
  @Get()
  health() {
    return { status: 'ok', service: 'fleet-telemetry', ts: new Date().toISOString() };
  }
}
