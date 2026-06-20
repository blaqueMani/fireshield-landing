import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { haversineDistanceM } from '@fireshield/gis-utils';
import { Redis } from 'ioredis';
import { ConfigService } from '@nestjs/config';

interface CrewPosition {
  crewId: string;
  name: string;
  phone: string;
  fcmToken: string | null;
  lat: number;
  lng: number;
  lastSeenAt: string;
}

@Injectable()
export class CrewSelectorService {
  private readonly logger = new Logger(CrewSelectorService.name);
  private readonly prisma = new PrismaClient();
  private readonly redis: Redis;

  constructor(config: ConfigService) {
    this.redis = new Redis(config.getOrThrow<string>('REDIS_URL'));
  }

  /**
   * Find the nearest available crew to a target location.
   * Crew positions are updated by the fleet telemetry service via Redis.
   * Falls back to crew home position if no live telemetry is available.
   */
  async findNearestCrew(targetLat: number, targetLng: number): Promise<{
    crewId: string;
    name: string;
    phone: string;
    fcmToken: string | null;
    distanceM: number;
    position: { lat: number; lng: number };
  } | null> {
    const crews = await this.prisma.crew.findMany({ where: { active: true } });
    if (crews.length === 0) {
      this.logger.warn('No active crews found');
      return null;
    }

    let bestCrew: (typeof crews)[0] | null = null;
    let bestDistance = Infinity;
    let bestPosition = { lat: 0, lng: 0 };

    for (const crew of crews) {
      const position = await this.getCrewPosition(crew.id, crew.homeLat, crew.homeLng);
      if (!position) continue;

      const distance = haversineDistanceM(targetLat, targetLng, position.lat, position.lng);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestCrew = crew;
        bestPosition = position;
      }
    }

    if (!bestCrew) return null;

    return {
      crewId: bestCrew.id,
      name: bestCrew.name,
      phone: bestCrew.phone,
      fcmToken: bestCrew.fcmToken,
      distanceM: bestDistance,
      position: bestPosition,
    };
  }

  private async getCrewPosition(
    crewId: string,
    homeLat: number | null,
    homeLng: number | null,
  ): Promise<{ lat: number; lng: number } | null> {
    // Live position from fleet telemetry (updated every 30s)
    const live = await this.redis.get(`crew:position:${crewId}`);
    if (live) {
      const parsed = JSON.parse(live) as { lat: number; lng: number };
      return parsed;
    }
    // Fall back to home depot position
    if (homeLat != null && homeLng != null) {
      return { lat: homeLat, lng: homeLng };
    }
    return null;
  }
}
