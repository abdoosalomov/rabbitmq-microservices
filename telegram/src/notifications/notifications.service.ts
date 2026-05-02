import { Injectable, Logger } from '@nestjs/common';
import { SendMessageDto } from './dto/send-message.dto';
import { HttpService } from '../http/http.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class NotificationsService {
    private readonly logger = new Logger(NotificationsService.name);
    private readonly telegramBaseUrl = 'https://api.telegram.org/bot';
    private readonly botToken: string;

    constructor(
        private readonly httpService: HttpService,
        private readonly config: ConfigService,
    ) {
        this.botToken = this.config.getOrThrow<string>('TELEGRAM_BOT_TOKEN');
    }

    async sendMessage(payload: SendMessageDto, attempt: number) {
        try {
            const chatId = this.config.getOrThrow<string>('TELEGRAM_CHAT_ID');
            const text = `🔔 <b>NEW MESSAGE!</b>\n\n🆔 <b>ID:</b> <code>${payload.id}</code>\n\n💬 <b>Content:</b>\n<code>${payload.content}</code>`;

            await this.httpService.post(
                this.telegramBaseUrl + this.botToken + '/sendMessage',
                {
                    chat_id: chatId,
                    text,
                    parse_mode: 'HTML',
                },
            );
        } catch (error) {
            this.logger.error(
                `Error during sending message to telegram! attempt=${attempt}`,
                error,
            );
            throw error;
        }
    }
}
