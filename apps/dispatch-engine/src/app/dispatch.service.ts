import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { MatchedPropertyAlertEvent, MatchedProperty } from '@fireshield/alert-types';
import { calculateApproachVector } from '@fireshield/gis-utils';
import { CrewSelectorService } from './selector/crew-selector.service';
import { NotifierService } from './notifier/notifier.service';

@Injectable()
export class DispatchService {
  private readonly logger = new Logger(DispatchService.name);
  private readonly prisma = new PrismaClient();

  constructor(
    private readonly crewSelector: CrewSelectorService,
    private readonly notifier: NotifierService,
  ) {}

  async processMatchedAlert(event: MatchedPropertyAlertEvent): Promise<void> {
    const topProperties = event.matchedProperties.slice(0, 3); // dispatch for top 3

    for (const property of topProperties) {
      await this.dispatchForProperty(event, property);
    }
  }

  private async dispatchForProperty(
    event: MatchedPropertyAlertEvent,
    property: MatchedProperty,
  ): Promise<void> {
    const crew = await this.crewSelector.findNearestCrew(property.lat, property.lng);
    if (!crew) {
      this.logger.error('No available crew for dispatch — all crews unreachable');
      return;
    }

    const approachVector = calculateApproachVector(
      event.alert.lat,
      event.alert.lng,
      property.lat,
      property.lng,
      event.windData,
    );

    const dispatchOrder = await this.prisma.dispatchOrder.create({
      data: {
        propertyAlertId: event.propertyAlertId,
        crewId: crew.crewId,
        approachVector: approachVector as object,
        windData: event.windData as object,
        status: 'PENDING',
      },
    });

    await this.notifier.notifyCrew({
      dispatchOrderId: dispatchOrder.id,
      crewPhone: crew.phone,
      crewFcmToken: crew.fcmToken ?? undefined,
      fireLocation: { lat: event.alert.lat, lng: event.alert.lng },
      targetProperty: {
        address: property.address,
        lat: property.lat,
        lng: property.lng,
        priorityTier: property.priorityTier,
        roofType: property.roofType,
        priorityScore: property.priorityScore,
      },
      approachVector,
      windData: event.windData,
      alertSource: event.alert.source,
      alertConfidence: event.alert.confidencePct,
    });

    await this.prisma.dispatchOrder.update({
      where: { id: dispatchOrder.id },
      data: { notificationSent: true, notificationAt: new Date() },
    });

    this.logger.log(
      `Dispatched crew ${crew.name} to ${property.address} ` +
        `(score: ${property.priorityScore.toFixed(0)}, distance: ${property.distanceM.toFixed(0)}m)`,
    );
  }
}

type MatchedPropertyAlertEvent = import('@fireshield/alert-types').MatchedPropertyAlertEvent;
type MatchedProperty = import('@fireshield/alert-types').MatchedProperty;
