import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class PropertyHealthController {
  @Get()
  health() {
    return { status: 'ok', service: 'property-matcher', ts: new Date().toISOString() };
  }
}
