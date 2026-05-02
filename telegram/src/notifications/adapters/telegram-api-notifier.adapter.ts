import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '../../http/http.service';
import { SendMessageDto } from '../dto/send-message.dto';
import { TelegramNotifierPort } from '../ports/telegram-notifier.port';

@Injectable()
export class TelegramApiNotifierAdapter implements TelegramNotifierPort {
    private readonly telegramBaseUrl = 'https://api.telegram.org/bot';
    private readonly botToken: string;

    constructor(
        private readonly httpService: HttpService,
        private readonly config: ConfigService,
    ) {
        this.botToken = this.config.getOrThrow<string>('TELEGRAM_BOT_TOKEN');
    }

    async send(payload: SendMessageDto): Promise<void> {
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
    }
}
