export const RabbitMQConstants = {
    RABBITMQ_CLIENT: Symbol('RABBITMQ_CLIENT'),
    MESSAGE_CREATED_EVENT: 'message.created',
    TELEGRAM_NOTIFICATION_EVENT: 'message.telegram',
    TELEGRAM_QUEUE: 'telegram_queue',
} as const;
