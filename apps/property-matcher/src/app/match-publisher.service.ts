import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import { MatchedPropertyAlertEvent } from '@fireshield/alert-types';

const EXCHANGE = 'dispatch';
const ROUTING_KEY = 'dispatch.property.matched';

@Injectable()
export class MatchPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MatchPublisherService.name);
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const url = this.config.getOrThrow<string>('RABBITMQ_URL');
    this.connection = await amqp.connect(url);
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange(EXCHANGE, 'topic', { durable: true });
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }

  async publishMatch(event: MatchedPropertyAlertEvent): Promise<void> {
    const payload = Buffer.from(JSON.stringify(event));
    this.channel!.publish(EXCHANGE, ROUTING_KEY, payload, {
      persistent: true,
      contentType: 'application/json',
      messageId: event.propertyAlertId,
    });
  }
}

type MatchedPropertyAlertEvent = import('@fireshield/alert-types').MatchedPropertyAlertEvent;
