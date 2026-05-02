import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { RabbitmqModule } from '../rabbitmq/rabbitmq.module';
import { RedisModule } from '../redis/redis.module';
import {
    RabbitMqMessagePublisherAdapter,
    RedisProcessedMessageRepositoryAdapter,
} from './messages.adapters';
import { MESSAGE_PUBLISHER_PORT } from './ports/message-publisher.port';
import { PROCESSED_MESSAGE_REPOSITORY_PORT } from './ports/processed-message-repository.port';

@Module({
    imports: [RabbitmqModule, RedisModule],
    providers: [
        MessagesService,
        RabbitMqMessagePublisherAdapter,
        RedisProcessedMessageRepositoryAdapter,
        {
            provide: MESSAGE_PUBLISHER_PORT,
            useExisting: RabbitMqMessagePublisherAdapter,
        },
        {
            provide: PROCESSED_MESSAGE_REPOSITORY_PORT,
            useExisting: RedisProcessedMessageRepositoryAdapter,
        },
    ],
    controllers: [MessagesController],
})
export class MessagesModule {}
