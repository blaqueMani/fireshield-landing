import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import axios from 'axios';
import { FireAlertEvent } from '@fireshield/alert-types';
import { WESTERN_CAPE_BBOX, bboxToFirmsString } from '@fireshield/gis-utils';
import { AlertPublisherService } from '../publisher/alert-publisher.service';

interface FirmsHotspot {
  latitude: string;
  longitude: string;
  bright_ti4: string;
  scan: string;
  track: string;
  acq_date: string;
  acq_time: string;
  satellite: string;
  confidence: string;
  frp: string;
}

@Injectable()
export class FirmsIngestorService {
  private readonly logger = new Logger(FirmsIngestorService.name);
  private readonly apiKey: string;
  private readonly seenIds = new Set<string>();

  constructor(
    private readonly config: ConfigService,
    private readonly publisher: AlertPublisherService,
  ) {
    this.apiKey = this.config.getOrThrow<string>('NASA_FIRMS_API_KEY');
  }

  // Poll every 5 minutes during fire season (Oct–Apr); every 15 min off-season
  @Cron('*/5 * * * *')
  async pollFirms(): Promise<void> {
    this.logger.debug('Polling NASA FIRMS for Western Cape hotspots...');
    try {
      const hotspots = await this.fetchViirsHotspots();
      let published = 0;
      for (const h of hotspots) {
        const id = this.hotspotId(h);
        if (this.seenIds.has(id)) continue;
        this.seenIds.add(id);
        const event = this.toFireAlertEvent(h, id);
        await this.publisher.publishFireAlert(event);
        published++;
      }
      if (published > 0) {
        this.logger.log(`Published ${published} new FIRMS hotspots`);
      }
    } catch (err) {
      this.logger.error('FIRMS poll failed', err);
    }
    // Prune seen set to avoid unbounded growth (keep last 2000)
    if (this.seenIds.size > 2000) {
      const arr = [...this.seenIds];
      arr.slice(0, arr.length - 1000).forEach(id => this.seenIds.delete(id));
    }
  }

  private async fetchViirsHotspots(): Promise<FirmsHotspot[]> {
    const bbox = bboxToFirmsString(WESTERN_CAPE_BBOX);
    // VIIRS SNPP — 375m resolution, near-real-time (NRT), 24h window
    const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${this.apiKey}/VIIRS_SNPP_NRT/${bbox}/1`;
    const response = await axios.get<string>(url, { timeout: 30_000 });
    return this.parseFirmsCsv(response.data);
  }

  private parseFirmsCsv(csv: string): FirmsHotspot[] {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim());
    return lines.slice(1).map(line => {
      const values = line.split(',');
      return Object.fromEntries(
        headers.map((h, i) => [h, values[i]?.trim() ?? '']),
      ) as unknown as FirmsHotspot;
    });
  }

  private hotspotId(h: FirmsHotspot): string {
    return `firms:${h.acq_date}T${h.acq_time}:${h.latitude}:${h.longitude}`;
  }

  private toFireAlertEvent(h: FirmsHotspot, id: string): FireAlertEvent {
    const acqDatetime = new Date(
      `${h.acq_date}T${h.acq_time.padStart(4, '0').slice(0, 2)}:${h.acq_time.padStart(4, '0').slice(2)}:00Z`,
    ).toISOString();

    return {
      id: crypto.randomUUID(),
      source: 'NASA_FIRMS',
      externalId: id,
      lat: parseFloat(h.latitude),
      lng: parseFloat(h.longitude),
      confidencePct: this.parseConfidence(h.confidence),
      brightnessThermal: parseFloat(h.bright_ti4) || undefined,
      frp: parseFloat(h.frp) || undefined,
      acqDatetime,
      rawPayload: h as unknown as Record<string, unknown>,
      publishedAt: new Date().toISOString(),
    };
  }

  private parseConfidence(raw: string): number | undefined {
    // VIIRS confidence: 'l' (low ~25%), 'n' (nominal ~50%), 'h' (high ~75%)
    const map: Record<string, number> = { l: 25, n: 50, h: 75 };
    if (raw in map) return map[raw];
    const n = parseInt(raw, 10);
    return isNaN(n) ? undefined : n;
  }
}

// Re-export the type so callers don't need to import from schema
type FireAlertEvent = import('@fireshield/alert-types').FireAlertEvent;
