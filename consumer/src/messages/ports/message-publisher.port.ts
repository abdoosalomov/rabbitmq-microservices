import { MessageReceivedDto } from '../dto/message-received.dto';

export const MESSAGE_PUBLISHER_PORT = Symbol('MESSAGE_PUBLISHER_PORT');

export interface MessagePublisherPort {
    publishToTelegramQueue(payload: MessageReceivedDto): Promise<void>;
}
