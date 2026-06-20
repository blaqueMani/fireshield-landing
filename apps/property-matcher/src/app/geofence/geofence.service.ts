import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import { haversineDistanceM } from '@fireshield/gis-utils';
import { MatchedProperty } from '@fireshield/alert-types';

const DEFAULT_RADIUS_M = 5_000; // 5 km — configurable per deployment

@Injectable()
export class GeofenceService {
  private readonly logger = new Logger(GeofenceService.name);
  private readonly prisma = new PrismaClient();
  private readonly radiusM: number;

  constructor(config: ConfigService) {
    this.radiusM = config.get<number>('GEOFENCE_RADIUS_M', DEFAULT_RADIUS_M);
  }

  /**
   * Find all registered active properties within radiusM of the fire hotspot.
   * Uses PostGIS for accuracy on large datasets; haversine fallback for tests.
   */
  async findPropertiesInRange(
    fireLat: number,
    fireLng: number,
  ): Promise<Array<MatchedProperty & { _raw: { priorityTier: string; roofType: string; clientId: string } }>> {
    // PostGIS query — ST_DWithin on geography (accurate spheroidal distance)
    const rawResults = await this.prisma.$queryRaw<
      Array<{
        id: string;
        client_id: string;
        address: string;
        lat: number;
        lng: number;
        priority_tier: string;
        roof_type: string;
        distance_m: number;
      }>
    >`
      SELECT
        p.id,
        p.client_id,
        p.address,
        p.lat,
        p.lng,
        p.priority_tier,
        p.roof_type,
        ST_Distance(
          ST_MakePoint(p.lng, p.lat)::geography,
          ST_MakePoint(${fireLng}, ${fireLat})::geography
        ) AS distance_m
      FROM properties p
      WHERE
        p.active = true
        AND ST_DWithin(
          ST_MakePoint(p.lng, p.lat)::geography,
          ST_MakePoint(${fireLng}, ${fireLat})::geography,
          ${this.radiusM}
        )
      ORDER BY distance_m ASC
      LIMIT 50
    `;

    this.logger.debug(
      `Found ${rawResults.length} properties within ${this.radiusM}m of (${fireLat}, ${fireLng})`,
    );

    return rawResults.map(r => ({
      propertyId: r.id,
      clientId: r.client_id,
      address: r.address,
      lat: r.lat,
      lng: r.lng,
      priorityTier: r.priority_tier as MatchedProperty['priorityTier'],
      roofType: r.roof_type as MatchedProperty['roofType'],
      distanceM: r.distance_m,
      priorityScore: 0, // scored separately
      _raw: { priorityTier: r.priority_tier, roofType: r.roof_type, clientId: r.client_id },
    }));
  }
}

type MatchedProperty = import('@fireshield/alert-types').MatchedProperty;
