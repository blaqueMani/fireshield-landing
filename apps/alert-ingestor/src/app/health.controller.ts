import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class AlertHealthController {
  @Get()
  health() {
    return { status: 'ok', service: 'alert-ingestor', ts: new Date().toISOString() };
  }
}
