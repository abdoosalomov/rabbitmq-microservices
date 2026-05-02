import { SendMessageDto } from '../dto/send-message.dto';

export const TELEGRAM_NOTIFIER_PORT = Symbol('TELEGRAM_NOTIFIER_PORT');

export interface TelegramNotifierPort {
    send(payload: SendMessageDto): Promise<void>;
}
