import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { RabbitmqModule } from '../rabbitmq/rabbitmq.module';

@Module({
    imports: [RabbitmqModule],
    providers: [MessagesService],
    controllers: [MessagesController],
})
export class MessagesModule {}
