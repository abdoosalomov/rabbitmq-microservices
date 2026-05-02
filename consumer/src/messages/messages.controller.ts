import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { MessageReceivedDto } from './dto/message-received.dto';
import { Channel, Message } from 'amqplib';
import { MessagesService } from './messages.service';
import { RabbitMQConstants } from '../rabbitmq/rabbitmq.constants';
import { ConfigService } from '@nestjs/config';

const MAX_RETRIES = 3;

@Controller()
export class MessagesController {
    constructor(
        private readonly messagesService: MessagesService,
        private readonly configService: ConfigService,
    ) {}

    private shouldUseManualAck(): boolean {
        return this.configService.get<string>('CONSUMER_NO_ACK') !== 'true';
    }

    @EventPattern(RabbitMQConstants.MESSAGE_CREATED_EVENT)
    async handleMessage(
        @Payload() payload: MessageReceivedDto,
        @Ctx() ctx: RmqContext,
    ) {
        const channel: Channel = ctx.getChannelRef();
        const originalMessage = ctx.getMessage() as Message;
        const retryCount = (originalMessage.properties.headers?.['x-retry-count'] ?? 0) as number;

        try {
            await this.messagesService.handleMessage(payload);
            if (this.shouldUseManualAck()) {
                channel.ack(originalMessage);
            }
        } catch {
            if (this.shouldUseManualAck()) {
                channel.ack(originalMessage);
            }

            if (retryCount < MAX_RETRIES) {
                channel.publish(
                    originalMessage.fields.exchange,
                    originalMessage.fields.routingKey,
                    Buffer.from(
                        JSON.stringify({
                            pattern: RabbitMQConstants.MESSAGE_CREATED_EVENT,
                            data: payload,
                        }),
                    ),
                    {
                        ...originalMessage.properties,
                        headers: {
                            ...originalMessage.properties.headers,
                            'x-retry-count': retryCount + 1,
                        },
                    },
                );
            }
        }
    }
}
