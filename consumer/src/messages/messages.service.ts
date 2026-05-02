import { Inject, Injectable, Logger } from '@nestjs/common';
import { MessageReceivedDto } from './dto/message-received.dto';
import { MESSAGE_PUBLISHER_PORT } from './ports/message-publisher.port';
import type { MessagePublisherPort } from './ports/message-publisher.port';
import { PROCESSED_MESSAGE_REPOSITORY_PORT } from './ports/processed-message-repository.port';
import type { ProcessedMessageRepositoryPort } from './ports/processed-message-repository.port';

@Injectable()
export class MessagesService {
    private readonly logger = new Logger(MessagesService.name);

    constructor(
        @Inject(MESSAGE_PUBLISHER_PORT)
        private readonly messagePublisher: MessagePublisherPort,
        @Inject(PROCESSED_MESSAGE_REPOSITORY_PORT)
        private readonly processedMessageRepository: ProcessedMessageRepositoryPort,
    ) {}

    async handleMessage(payload: MessageReceivedDto): Promise<void> {
        if (await this.processedMessageRepository.isDuplicate(payload.id)) {
            this.logger.warn(`Duplicate message skipped: ${payload.id}`);
            return;
        }

        try {
            this.logger.log(`Processing message: ${payload.id}`);
            await this.messagePublisher.publishToTelegramQueue(payload);
            await this.processedMessageRepository.markProcessed(payload.id);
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
