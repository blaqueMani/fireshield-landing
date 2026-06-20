import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import axios from 'axios';
import { FireAlertEvent } from '@fireshield/alert-types';
import { isWithinBbox, WESTERN_CAPE_BBOX } from '@fireshield/gis-utils';
import { AlertPublisherService } from '../publisher/alert-publisher.service';

// SA Weather Service Open Data Portal response shape (simplified)
interface SawsWarning {
  id: string;
  type: string;
  severity: string;
  headline: string;
  description: string;
  area: {
    description: string;
    polygon?: string; // WKT polygon or lat,lng pairs
    centroidLat?: number;
    centroidLng?: number;
  };
  effective: string;
  expires: string;
}

@Injectable()
export class SawsIngestorService {
  private readonly logger = new Logger(SawsIngestorService.name);
  private readonly sawsUrl: string;
  private readonly seenIds = new Set<string>();

  constructor(
    private readonly config: ConfigService,
    private readonly publisher: AlertPublisherService,
  ) {
    // SAWS Open Data Portal — fire weather warnings endpoint
    this.sawsUrl = this.config.get<string>(
      'SAWS_API_URL',
      'https://opendata.saws.org.za/api/v1/warnings',
    );
  }

  @Cron('*/10 * * * *')
  async pollSaws(): Promise<void> {
    this.logger.debug('Polling SAWS for fire weather warnings...');
    try {
      const warnings = await this.fetchFireWarnings();
      let published = 0;
      for (const w of warnings) {
        if (this.seenIds.has(w.id)) continue;
        this.seenIds.add(w.id);
        const event = this.toFireAlertEvent(w);
        if (!event) continue;
        await this.publisher.publishFireAlert(event);
        published++;
      }
      if (published > 0) {
        this.logger.log(`Published ${published} new SAWS fire warnings`);
      }
    } catch (err) {
      this.logger.error('SAWS poll failed', err);
    }
  }

  private async fetchFireWarnings(): Promise<SawsWarning[]> {
    const response = await axios.get<{ warnings: SawsWarning[] }>(this.sawsUrl, {
      params: { type: 'FIRE_WEATHER', region: 'Western Cape' },
      timeout: 15_000,
    });
    return response.data.warnings ?? [];
  }

  private toFireAlertEvent(w: SawsWarning): FireAlertEvent | null {
    const lat = w.area.centroidLat;
    const lng = w.area.centroidLng;
    if (!lat || !lng) return null;
    if (!isWithinBbox(lat, lng, WESTERN_CAPE_BBOX)) return null;

    return {
      id: crypto.randomUUID(),
      source: 'SAWS',
      externalId: w.id,
      lat,
      lng,
      acqDatetime: w.effective,
      rawPayload: w as unknown as Record<string, unknown>,
      publishedAt: new Date().toISOString(),
    };
  }
}

type FireAlertEvent = import('@fireshield/alert-types').FireAlertEvent;
