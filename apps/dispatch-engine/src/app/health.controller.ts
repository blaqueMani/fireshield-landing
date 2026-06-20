import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class DispatchHealthController {
  @Get()
  health() {
    return { status: 'ok', service: 'dispatch-engine', ts: new Date().toISOString() };
  }
}
