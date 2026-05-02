# Producer

HTTP-сервис на NestJS. Принимает запросы от клиентов, присваивает каждому сообщению UUID и публикует событие в RabbitMQ.

## Переменные окружения

| Переменная | Описание | По умолчанию |
|------------|----------|--------------|
| `PORT` | HTTP-порт | `7701` |
| `RABBITMQ_URL` | URL подключения к RabbitMQ | — |
| `RABBITMQ_QUEUE` | Имя очереди | — |

## Запуск

```bash
pnpm install
pnpm start:dev
```

## Эндпоинты

| Метод | Путь | Описание |
|-------|------|----------|
| `POST` | `/messages` | Отправить сообщение |

### POST /messages

**Тело запроса:**
```json
{
  "content": "Текст сообщения"
}
```

**Ответ:**
```json
{
  "id": "uuid"
}
```

Swagger UI: [http://localhost:7701/api](http://localhost:7701/api)
