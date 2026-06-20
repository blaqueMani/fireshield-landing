import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { DroneState } from '../flighthub/flighthub.service';

const DRONE_STATE_TTL_SEC = 120; // expire if no update for 2 min → drone is offline

@Injectable()
export class TelemetryStoreService {
  private readonly redis: Redis;
  private readonly logger = new Logger(TelemetryStoreService.name);

  constructor(config: ConfigService) {
    this.redis = new Redis(config.getOrThrow<string>('REDIS_URL'));
  }

  async updateDroneState(state: DroneState): Promise<void> {
    const key = `drone:state:${state.droneId}`;
    await this.redis.set(key, JSON.stringify(state), 'EX', DRONE_STATE_TTL_SEC);

    // Also update the crew-visible position index
    await this.redis.sadd('drones:active', state.droneId);
    this.logger.debug(`Updated telemetry for ${state.serialNumber}: ${state.lat},${state.lng} bat=${state.batteryPct}%`);
  }

  async getAllDroneStates(): Promise<DroneState[]> {
    const ids = await this.redis.smembers('drones:active');
    const states: DroneState[] = [];
    for (const id of ids) {
      const raw = await this.redis.get(`drone:state:${id}`);
      if (raw) {
        states.push(JSON.parse(raw) as DroneState);
      } else {
        // Key expired — remove from active set
        await this.redis.srem('drones:active', id);
      }
    }
    return states;
  }

  async getDroneState(droneId: string): Promise<DroneState | null> {
    const raw = await this.redis.get(`drone:state:${droneId}`);
    return raw ? (JSON.parse(raw) as DroneState) : null;
  }
}
