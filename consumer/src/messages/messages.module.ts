import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { RabbitmqModule } from '../rabbitmq/rabbitmq.module';
import { RedisModule } from '../redis/redis.module';

@Module({
    imports: [RabbitmqModule, RedisModule],
    providers: [MessagesService],
    controllers: [MessagesController],
})
export class MessagesModule {}
