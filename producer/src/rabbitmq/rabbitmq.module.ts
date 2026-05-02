import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { RabbitMQConstants } from './rabbitmq.constants';
import { ConfigService } from '@nestjs/config';
import { RabbitmqService } from './rabbitmq.service';

@Module({
    imports: [
        ClientsModule.registerAsync([
            {
                name: RabbitMQConstants.RABBITMQ_CLIENT,
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.RMQ,
                    options: {
                        urls: [
                            configService.getOrThrow<string>('RABBITMQ_URL'),
                        ],
                        queue: configService.getOrThrow<string>(
                            'RABBITMQ_QUEUE',
                        ),
                        queueOptions: { durable: true },
                        socketOptions: {
                            reconnectTimeInSeconds: 5,
                        },
                    },
                }),
                inject: [ConfigService],
            },
        ]),
    ],
    providers: [RabbitmqService],
    exports: [RabbitmqService],
})
export class RabbitmqModule {}
