import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import { FireAlertEvent } from '@fireshield/alert-types';

const EXCHANGE = 'fire.alerts';
const ROUTING_KEY = 'fire.alert.new';

@Injectable()
export class AlertPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AlertPublisherService.name);
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;
  private readonly rabbitmqUrl: string;

  constructor(private readonly config: ConfigService) {
    this.rabbitmqUrl = this.config.getOrThrow<string>('RABBITMQ_URL');
  }

  async onModuleInit() {
    await this.connect();
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }

  async publishFireAlert(event: FireAlertEvent): Promise<void> {
    if (!this.channel) await this.connect();
    const payload = Buffer.from(JSON.stringify(event));
    const published = this.channel!.publish(EXCHANGE, ROUTING_KEY, payload, {
      persistent: true,
      contentType: 'application/json',
      messageId: event.id,
      timestamp: Date.now(),
    });
    if (!published) {
      this.logger.warn(`Back-pressure: failed to publish alert ${event.id}`);
    }
  }

  private async connect(): Promise<void> {
    this.connection = await amqp.connect(this.rabbitmqUrl);
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange(EXCHANGE, 'topic', { durable: true });
    this.logger.log(`Connected to RabbitMQ — exchange: ${EXCHANGE}`);
  }
}

type FireAlertEvent = import('@fireshield/alert-types').FireAlertEvent;
