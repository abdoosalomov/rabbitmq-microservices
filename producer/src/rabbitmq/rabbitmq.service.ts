import { Inject, Injectable, Logger } from '@nestjs/common';
import { RabbitMQConstants } from './rabbitmq.constants';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom, retry, timer } from 'rxjs';

const MAX_RETRIES = 3;

@Injectable()
export class RabbitmqService {
    private readonly logger = new Logger(RabbitmqService.name);

    constructor(
        @Inject(RabbitMQConstants.RABBITMQ_CLIENT)
        private readonly client: ClientProxy,
    ) {}

    async publish(event: string, message: object): Promise<void> {
        await lastValueFrom(
            this.client.emit(event, message).pipe(
                retry({
                    count: MAX_RETRIES,
                    delay: (_, attempt) => {
                        const delay = attempt * 1000;
                        this.logger.warn(`Publish retry attempt=${attempt} delay=${delay}ms event=${event}`);
                        return timer(delay);
                    },
                }),
            ),
        );
    }
}
