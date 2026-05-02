import { Controller } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { SendMessageDto } from './dto/send-message.dto';
import { Channel, Message } from 'amqplib';
import { NotificationsService } from './notifications.service';
import { MESSAGE_TELEGRAM } from './notificatons.constants';

const MAX_RETRIES = 3;

@Controller()
export class NotificationsController {
    constructor(private readonly notificationService: NotificationsService) {}

    @EventPattern(MESSAGE_TELEGRAM)
    async handleMessage(
        @Payload() payload: SendMessageDto,
        @Ctx() ctx: RmqContext,
    ) {
        const channel: Channel = ctx.getChannelRef();
        const originalMessage = ctx.getMessage() as Message;
        const retryCount = (originalMessage.properties.headers?.[
            'x-retry-count'
        ] ?? 0) as number;

        try {
            await this.notificationService.sendMessage(payload, retryCount);
            channel.ack(originalMessage);
        } catch {
            channel.ack(originalMessage);

            if (retryCount < MAX_RETRIES) {
                channel.publish(
                    originalMessage.fields.exchange,
                    originalMessage.fields.routingKey,
                    Buffer.from(
                        JSON.stringify({ pattern: MESSAGE_TELEGRAM, data: payload }),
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
