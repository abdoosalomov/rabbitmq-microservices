import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChannelModel, ConfirmChannel, connect } from 'amqplib';

@Injectable()
export class RabbitmqService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(RabbitmqService.name);
    private connection: ChannelModel | null = null;
    private channel: ConfirmChannel | null = null;
    private isConnecting = false;

    private readonly maxConnectRetries = 10;
    private readonly connectRetryDelayMs = 2000;
    private readonly maxPublishRetries = 3;

    constructor(private readonly config: ConfigService) {}

    async onModuleInit(): Promise<void> {
        await this.connectWithRetry();
    }

    async onModuleDestroy(): Promise<void> {
        await this.channel?.close().catch(() => undefined);
        await this.connection?.close().catch(() => undefined);
        this.channel = null;
        this.connection = null;
    }

    async publish(event: string, message: object): Promise<void> {
        const queue = this.config.getOrThrow<string>('RABBITMQ_QUEUE');
        const content = Buffer.from(
            JSON.stringify({ pattern: event, data: message }),
        );

        for (let attempt = 1; attempt <= this.maxPublishRetries; attempt += 1) {
            try {
                await this.ensureConnected();
                await this.sendToQueue(queue, content, event);
                return;
            } catch (error) {
                this.logger.warn(
                    `Publish failed event=${event} attempt=${attempt}/${this.maxPublishRetries}`,
                );
                await this.reconnect();

                if (attempt === this.maxPublishRetries) {
                    this.logger.error(
                        `Publish exhausted retries event=${event}`,
                        error as Error,
                    );
                    throw error;
                }
            }
        }
    }

    private async connectWithRetry(): Promise<void> {
        const url = this.config.getOrThrow<string>('RABBITMQ_URL');
        const queue = this.config.getOrThrow<string>('RABBITMQ_QUEUE');

        for (let attempt = 1; attempt <= this.maxConnectRetries; attempt += 1) {
            try {
                this.connection = await connect(url);
                this.connection.on('close', () => {
                    this.logger.warn('RabbitMQ connection closed');
                    this.connection = null;
                    this.channel = null;
                });
                this.connection.on('error', (error) => {
                    this.logger.error('RabbitMQ connection error', error);
                });

                this.channel = await this.connection.createConfirmChannel();
                this.channel.on('close', () => {
                    this.logger.warn('RabbitMQ channel closed');
                    this.channel = null;
                });
                this.channel.on('error', (error) => {
                    this.logger.error('RabbitMQ channel error', error);
                });

                await this.channel.assertQueue(queue, { durable: true });
                this.logger.log('RabbitMQ confirm channel ready');
                return;
            } catch (error) {
                this.logger.warn(
                    `RabbitMQ connect failed attempt=${attempt}/${this.maxConnectRetries}`,
                );

                if (attempt === this.maxConnectRetries) {
                    this.logger.error('RabbitMQ connect exhausted retries', error as Error);
                    throw error;
                }

                await this.delay(this.connectRetryDelayMs);
            }
        }
    }

    private async ensureConnected(): Promise<void> {
        if (this.connection && this.channel) {
            return;
        }
        await this.reconnect();
    }

    private async reconnect(): Promise<void> {
        if (this.isConnecting) {
            while (this.isConnecting) {
                await this.delay(100);
            }
            return;
        }

        this.isConnecting = true;
        try {
            await this.connectWithRetry();
        } finally {
            this.isConnecting = false;
        }
    }

    private sendToQueue(
        queue: string,
        content: Buffer,
        event: string,
    ): Promise<void> {
        if (!this.channel) {
            throw new Error('RabbitMQ channel is not ready');
        }

        return new Promise<void>((resolve, reject) => {
            this.channel!.sendToQueue(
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

    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}
