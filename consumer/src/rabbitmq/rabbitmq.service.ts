import { Inject, Injectable } from '@nestjs/common';
import { RabbitMQConstants } from './rabbitmq.constants';
import { ClientProxy } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class RabbitmqService {
    constructor(
        @Inject(RabbitMQConstants.RABBITMQ_CLIENT)
        private readonly client: ClientProxy,
    ) {}

    async publish(event: string, message: object): Promise<void> {
        await lastValueFrom(this.client.emit(event, message));
    }
}
