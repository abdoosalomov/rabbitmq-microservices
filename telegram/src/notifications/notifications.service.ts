import { Inject, Injectable, Logger } from '@nestjs/common';
import { SendMessageDto } from './dto/send-message.dto';
import { TELEGRAM_NOTIFIER_PORT } from './ports/telegram-notifier.port';
import type { TelegramNotifierPort } from './ports/telegram-notifier.port';

@Injectable()
export class NotificationsService {
    private readonly logger = new Logger(NotificationsService.name);

    constructor(
        @Inject(TELEGRAM_NOTIFIER_PORT)
        private readonly telegramNotifier: TelegramNotifierPort,
    ) {}

    async sendMessage(payload: SendMessageDto, attempt: number) {
        try {
            await this.telegramNotifier.send(payload);
        } catch (error) {
            this.logger.error(
                `Error during sending message to telegram! attempt=${attempt}`,
                error,
            );
            throw error;
        }
    }
}
