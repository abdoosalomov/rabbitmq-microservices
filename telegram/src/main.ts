import { Logger, LogLevel } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

const isProduction = process.env.NODE_ENV === 'production';

const logger: LogLevel[] = isProduction
    ? ['error', 'warn', 'log']
    : ['error', 'warn', 'log', 'debug', 'verbose'];

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        AppModule,
        {
            logger,
            transport: Transport.RMQ,
            options: {
                urls: [process.env.RABBITMQ_URL!],
                queue: process.env.TELEGRAM_QUEUE!,
                queueOptions: { durable: true },
                noAck: false,
            },
        },
    );

    await app.listen();

    Logger.log('Telegram microservice successfully started', 'Bootstrap');
}

bootstrap();
