import { Controller, Get, Sse } from '@nestjs/common';
import { Observable, interval } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { TelemetryStoreService } from './store/telemetry-store.service';

@Controller('telemetry')
export class TelemetrySseController {
  constructor(private readonly store: TelemetryStoreService) {}

  // Server-Sent Events — ops dashboard subscribes to this for live drone positions
  @Sse('stream')
  stream(): Observable<{ data: string }> {
    return interval(5_000).pipe(
      switchMap(() => this.store.getAllDroneStates()),
      map(states => ({ data: JSON.stringify({ drones: states, ts: new Date().toISOString() }) })),
    );
  }

  @Get('snapshot')
  async snapshot() {
    const drones = await this.store.getAllDroneStates();
    return { drones, ts: new Date().toISOString() };
  }
}
