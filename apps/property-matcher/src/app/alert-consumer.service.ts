import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import { FireAlertEventSchema } from '@fireshield/alert-types';
import { GeofenceService } from './geofence/geofence.service';
import { PropertyScorerService } from './scorer/property-scorer.service';
import { MatchPublisherService } from './match-publisher.service';
import { fetchWindData } from './weather/wind-fetcher';

const EXCHANGE = 'fire.alerts';
const QUEUE = 'property-matcher.fire-alerts';
const ROUTING_KEY = 'fire.alert.new';

@Injectable()
export class AlertConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AlertConsumerService.name);
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly geofence: GeofenceService,
    private readonly scorer: PropertyScorerService,
    private readonly matchPublisher: MatchPublisherService,
  ) {}

  async onModuleInit() {
    const url = this.config.getOrThrow<string>('RABBITMQ_URL');
    this.connection = await amqp.connect(url);
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange(EXCHANGE, 'topic', { durable: true });
    const q = await this.channel.assertQueue(QUEUE, { durable: true });
    await this.channel.bindQueue(q.queue, EXCHANGE, ROUTING_KEY);
    this.channel.prefetch(5);

    await this.channel.consume(q.queue, async msg => {
      if (!msg) return;
      try {
        const raw = JSON.parse(msg.content.toString());
        const alert = FireAlertEventSchema.parse(raw);
        await this.processAlert(alert);
        this.channel!.ack(msg);
      } catch (err) {
        this.logger.error('Failed to process fire alert', err);
        this.channel!.nack(msg, false, false); // dead-letter, don't requeue
      }
    });

    this.logger.log('Consuming fire alerts from RabbitMQ');
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }

  private async processAlert(alert: import('@fireshield/alert-types').FireAlertEvent): Promise<void> {
    this.logger.log(`Processing alert ${alert.id} from ${alert.source} at (${alert.lat}, ${alert.lng})`);

    const matchedProperties = await this.geofence.findPropertiesInRange(alert.lat, alert.lng);
    if (matchedProperties.length === 0) {
      this.logger.debug(`No registered properties within range of alert ${alert.id}`);
      return;
    }

    const scored = this.scorer.scoreAndSort(matchedProperties);
    const windData = await fetchWindData(alert.lat, alert.lng);

    await this.matchPublisher.publishMatch({
      propertyAlertId: crypto.randomUUID(),
      alert,
      matchedProperties: scored,
      windData,
      publishedAt: new Date().toISOString(),
    });

    this.logger.log(
      `Alert ${alert.id}: ${scored.length} properties matched, top priority: ${scored[0]?.address}`,
    );
  }
}
