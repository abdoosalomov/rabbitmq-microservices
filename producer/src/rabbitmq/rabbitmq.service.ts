import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';

@Injectable()
export class RabbitmqService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(RabbitmqService.name);
    private connection!: amqp.Connection;
    private channel!: amqp.ConfirmChannel;

    constructor(private readonly config: ConfigService) {}

    async onModuleInit(): Promise<void> {
        const url = this.config.getOrThrow<string>('RABBITMQ_URL');
        const queue = this.config.getOrThrow<string>('RABBITMQ_QUEUE');

        this.connection = await amqp.connect(url);
        this.channel = await this.connection.createConfirmChannel();
        await this.channel.assertQueue(queue, { durable: true });
        this.logger.log('RabbitMQ confirm channel ready');
    }

    async onModuleDestroy(): Promise<void> {
        await this.channel?.close();
        await this.connection?.close();
    }

    async publish(event: string, message: object): Promise<void> {
        const queue = this.config.getOrThrow<string>('RABBITMQ_QUEUE');
        const content = Buffer.from(
            JSON.stringify({ pattern: event, data: message }),
        );

        return new Promise<void>((resolve, reject) => {
            this.channel.sendToQueue(
                queue,
                content,
                { persistent: true, contentType: 'application/json' },
                (err) => {
                    if (err) {
                        this.logger.error(`Broker nacked message event=${event}`, err);
                        reject(err);
                    } else {
                        resolve();
                    }
                },
            );
        });
    }
}
