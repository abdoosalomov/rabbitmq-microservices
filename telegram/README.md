# Telegram

RabbitMQ-микросервис на NestJS. Читает события из `telegram_queue` и отправляет уведомления через Telegram Bot API.

## Архитектура

- Use-case слой: `NotificationsService`
- Порт: `TelegramNotifierPort`
- Адаптер инфраструктуры: `TelegramApiNotifierAdapter` (HTTP + Telegram Bot API)

## Переменные окружения

| Переменная | Описание |
|------------|----------|
| `RABBITMQ_URL` | URL подключения к RabbitMQ |
| `TELEGRAM_QUEUE` | Имя очереди для Telegram-событий |
| `TELEGRAM_BOT_TOKEN` | Токен бота от @BotFather |
| `TELEGRAM_CHAT_ID` | ID целевого чата или канала |

## Запуск

```bash
pnpm install
pnpm start:dev
```

## Повторные попытки

При ошибке отправки — до 3 повторных попыток через заголовок `x-retry-count`. После 3 неудач сообщение отбрасывается.
