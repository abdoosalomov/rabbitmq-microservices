import { Injectable, Logger } from '@nestjs/common';
import { MessageReceivedDto } from './dto/message-received.dto';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service';
import { RabbitMQConstants } from '../rabbitmq/rabbitmq.constants';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class MessagesService {
    private readonly logger = new Logger(MessagesService.name);

    constructor(
        private readonly rabbitmqService: RabbitmqService,
        private readonly redisService: RedisService,
    ) {}

    async handleMessage(payload: MessageReceivedDto): Promise<void> {
        if (await this.redisService.isDuplicate(payload.id)) {
            this.logger.warn(`Duplicate message skipped: ${payload.id}`);
            return;
        }

        try {
            this.logger.log(`Processing message: ${payload.id}`);
            await this.rabbitmqService.publish(
                RabbitMQConstants.TELEGRAM_NOTIFICATION_EVENT,
                payload,
            );
            await this.redisService.markProcessed(payload.id);
            this.logger.log(`Message processed successfully: ${payload.id}`);
        } catch (error) {
            this.logger.error(
                `Failed to process message: ${payload.id}`,
                error,
            );
            throw error;
        }
    }
}
