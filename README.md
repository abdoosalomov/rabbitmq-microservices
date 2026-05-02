# RabbitMQ Микросервисы

Микросервисная архитектура на базе NestJS с брокером сообщений RabbitMQ и уведомлениями в Telegram.

## Архитектура

```
HTTP Клиент
    │
    ▼
┌─────────────┐    messages_queue    ┌──────────────┐    telegram_queue    ┌──────────────┐
│   Producer  │ ──────────────────► │   Consumer   │ ──────────────────► │   Telegram   │
│  (HTTP API) │                     │  (RMQ only)  │                     │  (RMQ only)  │
└─────────────┘                     └──────────────┘                     └──────────────┘
      :7701                                                                      │
                                                                                 ▼
                                                                        Telegram Bot API
```

**Поток сообщений:**
1. Клиент отправляет `POST /messages` в Producer
2. Producer присваивает UUID, публикует в `messages_queue`
3. Consumer получает сообщение, обрабатывает, подтверждает (manual ack) или работает в auto-ack режиме, пересылает в `telegram_queue`
4. Telegram-сервис получает событие, отправляет уведомление через Bot API

## Архитектурный подход

- Каждый сервис построен на модульной архитектуре NestJS
- В `consumer` и `telegram` бизнес-логика отделена от инфраструктуры через порты и адаптеры (ports/adapters)
- Use-case слой зависит от абстракций, а не от конкретных RabbitMQ/Redis/HTTP клиентов (DIP)

## Требования

- [Docker](https://docs.docker.com/get-docker/) и Docker Compose
- Токен Telegram-бота и ID чата ([создать бота](https://t.me/BotFather))

## Быстрый старт

**1. Клонировать и настроить окружение:**

```bash
git clone https://github.com/abdoosalomov/rabbitmq-microservices.git
cd rabitmq-microservices
cp .env.example .env
```

**2. Заполнить `.env`:**

```env
TELEGRAM_BOT_TOKEN=токен_бота
TELEGRAM_CHAT_ID=id_чата
```

**3. Запустить все сервисы:**

```bash
docker compose up --build
```

**4. Отправить тестовое сообщение:**

```bash
curl -X POST http://localhost:7701/messages \
  -H "Content-Type: application/json" \
  -d '{"content": "Привет от RabbitMQ!"}'
```

**5. Управление RabbitMQ:**

Открыть [http://localhost:15672](http://localhost:15672) — логин: `admin` / пароль: `admin`

## Сервисы

| Сервис   | Порт | Описание |
|----------|------|----------|
| Producer | 7701 | REST API — принимает сообщения, публикует в RabbitMQ |
| Consumer | —    | Читает `messages_queue`, пересылает в `telegram_queue` |
| Telegram | —    | Читает `telegram_queue`, отправляет уведомления в Telegram |
| RabbitMQ | 5672 / 15672 | Брокер сообщений / UI управления |

## Переменные окружения

| Переменная | Сервис | Описание |
|------------|--------|----------|
| `RABBITMQ_URL` | все | URL подключения к RabbitMQ |
| `RABBITMQ_QUEUE` | producer, consumer | Очередь для сообщений |
| `TELEGRAM_QUEUE` | consumer, telegram | Очередь для Telegram-событий |
| `REDIS_URL` | consumer | URL подключения к Redis для дедупликации |
| `CONSUMER_NO_ACK` | consumer | `true` = auto-ack, `false` = manual ack |
| `TELEGRAM_BOT_TOKEN` | telegram | Токен бота от @BotFather |
| `TELEGRAM_CHAT_ID` | telegram | ID целевого чата или канала |
| `PORT` | producer | HTTP-порт (по умолчанию: 7701) |

## Локальная разработка

Каждый сервис — независимое NestJS-приложение. Запуск отдельного сервиса:

```bash
cd producer   # или consumer / telegram
pnpm install
cp .env.example .env  # заполнить значения
pnpm start:dev
```

RabbitMQ должен быть запущен. Старт только брокера:

```bash
docker compose up rabbitmq
```

## API документация

Swagger UI доступен по адресу [http://localhost:7701/api](http://localhost:7701/api) при запущенном Producer.

## Механизм повторных попыток

- **Producer**: подтверждение публикации через confirm channel + retry/reconnect при временных ошибках соединения
- **Consumer**: при ошибке обработки — `ack` + повторная публикация в очередь (до 3 раз через заголовок `x-retry-count`)
- **Telegram**: при ошибке отправки — до 3 повторных попыток через заголовок `x-retry-count`
