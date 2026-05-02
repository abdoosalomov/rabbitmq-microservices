import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';

@ApiTags('messages')
@Controller('messages')
export class MessagesController {
    constructor(private readonly messagesService: MessagesService) {}

    @Post()
    @ApiOperation({ summary: 'Отправить сообщение в RabbitMQ' })
    @ApiResponse({ status: 201, description: 'Сообщение опубликовано', schema: { example: { id: 'uuid' } } })
    @ApiResponse({ status: 400, description: 'Некорректные данные запроса' })
    async create(@Body() requestBody: CreateMessageDto) {
        return this.messagesService.sendMessage(requestBody);
    }
}
