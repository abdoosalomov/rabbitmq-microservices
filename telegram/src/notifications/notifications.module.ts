import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { HttpModule } from '../http/http.module';
import { TelegramApiNotifierAdapter } from './adapters/telegram-api-notifier.adapter';
import { TELEGRAM_NOTIFIER_PORT } from './ports/telegram-notifier.port';

@Module({
    imports: [HttpModule],
    providers: [
        NotificationsService,
        TelegramApiNotifierAdapter,
        {
            provide: TELEGRAM_NOTIFIER_PORT,
            useExisting: TelegramApiNotifierAdapter,
        },
    ],
    controllers: [NotificationsController],
})
export class NotificationsModule {}
