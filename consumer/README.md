# Consumer

RabbitMQ-микросервис на NestJS. Читает сообщения из `messages_queue`, обрабатывает их и пересылает в `telegram_queue`.

## Переменные окружения

| Переменная | Описание |
|------------|----------|
| `RABBITMQ_URL` | URL подключения к RabbitMQ |
| `RABBITMQ_QUEUE` | Имя очереди для входящих сообщений |
| `TELEGRAM_QUEUE` | Имя очереди для исходящих Telegram-событий |
| `REDIS_URL` | URL подключения к Redis для дедупликации |
| `CONSUMER_NO_ACK` | `true` для auto-ack, `false` для manual ack (по умолчанию) |

## Запуск

```bash
pnpm install
pnpm start:dev
```

## Обработка ошибок

- Успешная обработка → `ack`
- Ошибка → `ack` + повторная публикация в очередь через заголовок `x-retry-count` (до 3 раз)

## Архитектура

- Use-case слой: `MessagesService`
- Порты: `MessagePublisherPort`, `ProcessedMessageRepositoryPort`
- Адаптеры: RabbitMQ-паблишер и Redis-репозиторий
