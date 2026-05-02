import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { AppModule } from './app.module';

function getNoAckFromEnv(): boolean {
    return process.env.CONSUMER_NO_ACK === 'true';
}

async function bootstrap() {
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
        AppModule,
        {
            transport: Transport.RMQ,
            options: {
                urls: [process.env.RABBITMQ_URL!],
                queue: process.env.RABBITMQ_QUEUE!,
                queueOptions: { durable: true },
                noAck: getNoAckFromEnv(),
            },
        },
    );
    await app.listen();
}

bootstrap();
