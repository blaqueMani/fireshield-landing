import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import { MatchedPropertyAlertEventSchema } from '@fireshield/alert-types';
import { DispatchService } from './dispatch.service';

const EXCHANGE = 'dispatch';
const QUEUE = 'dispatch-engine.matched-alerts';
const ROUTING_KEY = 'dispatch.property.matched';

@Injectable()
export class MatchConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MatchConsumerService.name);
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly dispatchService: DispatchService,
  ) {}

  async onModuleInit() {
    const url = this.config.getOrThrow<string>('RABBITMQ_URL');
    this.connection = await amqp.connect(url);
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange(EXCHANGE, 'topic', { durable: true });
    const q = await this.channel.assertQueue(QUEUE, { durable: true });
    await this.channel.bindQueue(q.queue, EXCHANGE, ROUTING_KEY);
    this.channel.prefetch(3); // process 3 dispatches concurrently max

    await this.channel.consume(q.queue, async msg => {
      if (!msg) return;
      try {
        const raw = JSON.parse(msg.content.toString());
        const event = MatchedPropertyAlertEventSchema.parse(raw);
        await this.dispatchService.processMatchedAlert(event);
        this.channel!.ack(msg);
      } catch (err) {
        this.logger.error('Dispatch processing failed', err);
        this.channel!.nack(msg, false, false);
      }
    });

    this.logger.log('Dispatch engine consuming matched alerts from RabbitMQ');
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }
}
