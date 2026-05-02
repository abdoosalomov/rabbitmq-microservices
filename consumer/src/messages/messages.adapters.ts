import { Injectable } from '@nestjs/common';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service';
import { RabbitMQConstants } from '../rabbitmq/rabbitmq.constants';
import { RedisService } from '../redis/redis.service';
import { MessageReceivedDto } from './dto/message-received.dto';
import { MessagePublisherPort } from './ports/message-publisher.port';
import { ProcessedMessageRepositoryPort } from './ports/processed-message-repository.port';

@Injectable()
export class RabbitMqMessagePublisherAdapter implements MessagePublisherPort {
    constructor(private readonly rabbitmqService: RabbitmqService) {}

    async publishToTelegramQueue(payload: MessageReceivedDto): Promise<void> {
        await this.rabbitmqService.publish(
            RabbitMQConstants.TELEGRAM_NOTIFICATION_EVENT,
            payload,
        );
    }
}

@Injectable()
export class RedisProcessedMessageRepositoryAdapter
    implements ProcessedMessageRepositoryPort
{
    constructor(private readonly redisService: RedisService) {}

    async isDuplicate(id: string): Promise<boolean> {
        return this.redisService.isDuplicate(id);
    }

    async markProcessed(id: string): Promise<void> {
        await this.redisService.markProcessed(id);
    }
}
