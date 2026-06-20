import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import axios from 'axios';
import { TelemetryStoreService } from '../store/telemetry-store.service';

// DJI FlightHub 2 device telemetry shape (simplified from DJI OpenAPI v2)
interface FlightHubDevice {
  device_sn: string;
  device_name: string;
  status: 'online' | 'offline';
  latest_telemetry?: {
    longitude: number;
    latitude: number;
    altitude: number;
    battery_charge: number; // percentage
    payloads?: Array<{ tank_level?: number }>; // liquid payload level in litres
    timestamp: number; // Unix ms
  };
}

export interface DroneState {
  droneId: string;        // our internal Drone.id
  serialNumber: string;   // DJI serial number
  lat: number;
  lng: number;
  altitudeM: number;
  batteryPct: number;
  tankLevelL: number;
  status: 'IDLE' | 'IN_FLIGHT' | 'RETURNING' | 'CHARGING' | 'OFFLINE';
  recordedAt: string;
}

@Injectable()
export class FlightHubService {
  private readonly logger = new Logger(FlightHubService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string | undefined;
  private readonly workspaceId: string | undefined;

  constructor(
    private readonly config: ConfigService,
    private readonly store: TelemetryStoreService,
  ) {
    this.baseUrl = this.config.get<string>(
      'DJI_FLIGHTHUB_URL',
      'https://flighthub.dji.com/api/v2',
    );
    this.apiKey = this.config.get<string>('DJI_FLIGHTHUB_API_KEY');
    this.workspaceId = this.config.get<string>('DJI_FLIGHTHUB_WORKSPACE_ID');
  }

  // Poll FlightHub every 30 seconds for live telemetry
  @Cron('*/30 * * * * *')
  async pollTelemetry(): Promise<void> {
    if (!this.apiKey || !this.workspaceId) {
      // Mock telemetry for development — generate realistic positions around Cape Town
      await this.publishMockTelemetry();
      return;
    }

    try {
      const devices = await this.fetchDevices();
      for (const device of devices) {
        if (!device.latest_telemetry) continue;
        const state = this.mapToState(device);
        await this.store.updateDroneState(state);
      }
    } catch (err) {
      this.logger.error('FlightHub poll failed', err);
    }
  }

  private async fetchDevices(): Promise<FlightHubDevice[]> {
    const response = await axios.get<{ data: { list: FlightHubDevice[] } }>(
      `${this.baseUrl}/workspaces/${this.workspaceId}/devices`,
      {
        headers: { 'X-Auth-Token': this.apiKey },
        timeout: 10_000,
      },
    );
    return response.data?.data?.list ?? [];
  }

  private mapToState(device: FlightHubDevice): DroneState {
    const t = device.latest_telemetry!;
    const tankLevel = t.payloads?.[0]?.tank_level ?? 40; // assume full if no data
    let status: DroneState['status'] = 'IDLE';
    if (device.status === 'offline') status = 'OFFLINE';
    else if (t.altitude > 5) status = 'IN_FLIGHT';

    return {
      droneId: device.device_sn, // use serial as droneId until mapped to DB
      serialNumber: device.device_sn,
      lat: t.latitude,
      lng: t.longitude,
      altitudeM: t.altitude,
      batteryPct: t.battery_charge,
      tankLevelL: tankLevel,
      status,
      recordedAt: new Date(t.timestamp).toISOString(),
    };
  }

  private async publishMockTelemetry(): Promise<void> {
    // Three mock drones near Constantia / Hout Bay depot
    const mockDrones: DroneState[] = [
      {
        droneId: 'mock-drone-1',
        serialNumber: 'SN-T50-001',
        lat: -34.0167 + (Math.random() - 0.5) * 0.01,
        lng: 18.4297 + (Math.random() - 0.5) * 0.01,
        altitudeM: 0,
        batteryPct: 85 + Math.round(Math.random() * 15),
        tankLevelL: 38 + Math.round(Math.random() * 2),
        status: 'IDLE',
        recordedAt: new Date().toISOString(),
      },
      {
        droneId: 'mock-drone-2',
        serialNumber: 'SN-T50-002',
        lat: -34.0567 + (Math.random() - 0.5) * 0.01,
        lng: 18.3897 + (Math.random() - 0.5) * 0.01,
        altitudeM: 0,
        batteryPct: 62 + Math.round(Math.random() * 10),
        tankLevelL: 40,
        status: 'CHARGING',
        recordedAt: new Date().toISOString(),
      },
      {
        droneId: 'mock-drone-3',
        serialNumber: 'SN-T50-003',
        lat: -34.0397 + (Math.random() - 0.5) * 0.02,
        lng: 18.4097 + (Math.random() - 0.5) * 0.02,
        altitudeM: Math.random() > 0.8 ? 35 : 0, // occasionally in flight
        batteryPct: 91 + Math.round(Math.random() * 9),
        tankLevelL: 35 + Math.round(Math.random() * 5),
        status: Math.random() > 0.8 ? 'IN_FLIGHT' : 'IDLE',
        recordedAt: new Date().toISOString(),
      },
    ];

    for (const drone of mockDrones) {
      await this.store.updateDroneState(drone);
    }
  }
}
