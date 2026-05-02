import { Injectable } from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service';
import { RabbitMQConstants } from '../rabbitmq/rabbitmq.constants';

@Injectable()
export class MessagesService {
    constructor(private readonly rabbitmqService: RabbitmqService) {}

    async sendMessage(dto: CreateMessageDto): Promise<{ id: string }> {
        const uuid = crypto.randomUUID();

        const message = {
            id: uuid,
            content: dto.content,
        };

        await this.rabbitmqService.publish(
            RabbitMQConstants.MESSAGE_CREATED_EVENT,
            message,
        );
        return { id: uuid };
    }
}
