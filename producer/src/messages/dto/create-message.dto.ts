import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMessageDto {
    @ApiProperty({ example: 'Привет от RabbitMQ!', description: 'Текст сообщения' })
    @IsNotEmpty()
    @IsString()
    content!: string;
}
