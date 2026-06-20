import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { ApproachVector } from '@fireshield/alert-types';

interface DispatchNotification {
  dispatchOrderId: string;
  crewPhone: string;
  crewFcmToken?: string;
  fireLocation: { lat: number; lng: number };
  targetProperty: {
    address: string;
    lat: number;
    lng: number;
    priorityTier: string;
    roofType: string;
    priorityScore: number;
  };
  approachVector: ApproachVector;
  windData: { directionDeg: number; speedKmh: number; gustKmh?: number };
  alertSource: string;
  alertConfidence?: number;
}

@Injectable()
export class NotifierService {
  private readonly logger = new Logger(NotifierService.name);
  private readonly vonageApiKey: string | undefined;
  private readonly vonageApiSecret: string | undefined;
  private readonly vonageSender: string;
  private readonly fcmServerKey: string | undefined;

  constructor(config: ConfigService) {
    this.vonageApiKey = config.get<string>('VONAGE_API_KEY');
    this.vonageApiSecret = config.get<string>('VONAGE_API_SECRET');
    this.vonageSender = config.get<string>('VONAGE_SENDER', 'FireShield');
    this.fcmServerKey = config.get<string>('FCM_SERVER_KEY');
  }

  async notifyCrew(notification: DispatchNotification): Promise<void> {
    const smsBody = this.buildSmsBody(notification);

    const results = await Promise.allSettled([
      this.sendSms(notification.crewPhone, smsBody),
      notification.crewFcmToken
        ? this.sendPushNotification(notification.crewFcmToken, notification)
        : Promise.resolve(),
    ]);

    results.forEach((result, i) => {
      if (result.status === 'rejected') {
        this.logger.error(`Notification channel ${i} failed`, result.reason);
      }
    });
  }

  private buildSmsBody(n: DispatchNotification): string {
    const windDir = this.compassDir(n.windData.directionDeg);
    const gustInfo = n.windData.gustKmh ? ` (gusts ${n.windData.gustKmh}km/h)` : '';
    return [
      `🔴 FIRESHIELD DISPATCH`,
      `Property: ${n.targetProperty.address}`,
      `Priority: ${n.targetProperty.priorityTier} | Roof: ${n.targetProperty.roofType}`,
      `Fire: ${n.fireLocation.lat.toFixed(4)},${n.fireLocation.lng.toFixed(4)} (${n.alertSource})`,
      `Wind: ${windDir} at ${n.windData.speedKmh}km/h${gustInfo}`,
      `Approach bearing: ${n.approachVector.bearing.toFixed(0)}° | Entry: ${n.approachVector.entryPoint.lat.toFixed(4)},${n.approachVector.entryPoint.lng.toFixed(4)}`,
      `ETA flight: ${n.approachVector.estimatedFlightSec}s`,
      `Order ID: ${n.dispatchOrderId.slice(0, 8)}`,
    ].join('\n');
  }

  private async sendSms(to: string, body: string): Promise<void> {
    if (!this.vonageApiKey || !this.vonageApiSecret) {
      this.logger.warn(`SMS not configured — would send to ${to}: ${body.slice(0, 50)}...`);
      return;
    }
    await axios.post(
      'https://rest.nexmo.com/sms/json',
      {
        api_key: this.vonageApiKey,
        api_secret: this.vonageApiSecret,
        to,
        from: this.vonageSender,
        text: body,
      },
      { timeout: 10_000 },
    );
    this.logger.log(`SMS sent to ${to}`);
  }

  private async sendPushNotification(token: string, n: DispatchNotification): Promise<void> {
    if (!this.fcmServerKey) {
      this.logger.warn('FCM not configured — skipping push notification');
      return;
    }
    await axios.post(
      'https://fcm.googleapis.com/fcm/send',
      {
        to: token,
        notification: {
          title: `🔴 DISPATCH: ${n.targetProperty.address}`,
          body: `Priority ${n.targetProperty.priorityTier} | Wind ${n.windData.speedKmh}km/h`,
          sound: 'alarm',
        },
        data: {
          dispatchOrderId: n.dispatchOrderId,
          propertyLat: String(n.targetProperty.lat),
          propertyLng: String(n.targetProperty.lng),
          fireLat: String(n.fireLocation.lat),
          fireLng: String(n.fireLocation.lng),
          approachBearing: String(n.approachVector.bearing),
        },
        priority: 'high',
      },
      {
        headers: { Authorization: `key=${this.fcmServerKey}` },
        timeout: 10_000,
      },
    );
    this.logger.log(`Push notification sent to crew device`);
  }

  private compassDir(deg: number): string {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(deg / 45) % 8] ?? 'N';
  }
}

type ApproachVector = import('@fireshield/alert-types').ApproachVector;
