# Notifications Module

## Objective

Centralize asynchronous notification flows in one place, decoupled from HTTP handlers and domain modules.

Current channels:

- RabbitMQ consumer for domain events
- WebSocket broadcast for real-time clients
- Email delivery using template service
- Notification persistence in PostgreSQL
- Authenticated HTTP list endpoint for frontend history

## Architecture

```text
users/auth -> publish user.created.v1 (RMQ) -> notifications-service
files      -> publish file.created.v1 (RMQ) -> notifications-service
                                      -> UserCreatedConsumer
                                      -> FileCreatedConsumer
                                      -> HandleUserCreatedNotificationUseCase
                                      -> HandleFileCreatedNotificationUseCase
                                      -> NotificationRepository (PostgreSQL)
                                      -> SendEmailService (template email)
                                      -> NotificationsGateway (WebSocket)
                                      -> NotificationsController (GET /notifications/list)
```

## Files

- `notifications.module.ts`
  - wires use cases, consumers and WS gateway
- `infrastructure/messaging/user-created.consumer.ts`
  - RMQ consumer (`@EventPattern('user.created.v1')`)
- `infrastructure/messaging/file-created.consumer.ts`
  - RMQ consumer (`@EventPattern('file.created.v1')`)
- `application/use-cases/handle-user-created-notification.use-case.ts`
  - orchestrates channels for the event
- `application/use-cases/handle-file-created-notification.use-case.ts`
  - orchestrates file event realtime notification
- `application/queries/list/list-notifications.handler.ts`
  - paginated query for persisted notifications
- `infrastructure/repositories/notification.repository.ts`
  - prisma persistence/read model for notifications
- `infrastructure/http/notifications.controller.ts`
  - authenticated endpoint to list notifications by user
- `infrastructure/realtime/notifications.gateway.ts`
  - websocket namespace `/notifications`
- `domain/constants/notification-events.ts`
  - WS event names

## Runtime

The notifications service runs as a hybrid app:

- HTTP server for WebSocket upgrade
- RMQ microservice for event consumption

Entrypoint:

- `src/main.notifications.ts`

## Environment Variables

- `RABBITMQ_URL` (default `amqp://guest:guest@localhost:5672`)
- `RABBITMQ_USERS_QUEUE` (default `users.events`)
- `RABBITMQ_FILES_QUEUE` (default `files.events`)
- `RABBITMQ_REQUEUE_ON_ERROR` (default `true`)
- `RABBITMQ_MAX_RETRIES` (default `3`)
- `NOTIFICATIONS_PORT` (default `8090`)
- `FRONTEND_URL` (used by websocket CORS)
- `JWT_SECRET` (required to validate WS tokens)

## Observability

- `GET /health/live`
- `GET /health/ready`
- `GET /metrics` (Prometheus format)
- Request correlation:
  - incoming `x-request-id` is reused
  - if absent, service creates a new one
  - propagated in event payload as `correlationId`

## WebSocket Contract

Namespace:

- `/notifications`

Published events:

- `user.created`
  - broadcast to all connected clients
- `user.created.private`
  - emitted to room `user:<userUuid>`
- `file.created`
  - broadcast to all connected clients
- `file.created.private`
  - emitted to room `user:<userUuid>` when file has owner

Client room join:

- pass JWT token in `auth.token` (or `Authorization: Bearer <token>`)
- room is derived from `userUuid` claim in token

## Persisted Notification Contract

Each consumed event is also stored in table `notifications` with:

- `type` (event name, e.g. `user.created.v1`)
- `title` and `message` (frontend-friendly text)
- `payload` (raw original event payload)
- `userUuid` (owner when applicable)
- read metadata (`isRead`, `readAt`)

## HTTP Endpoint

- `GET /notifications/list?page=1&dataPerPage=20&type=user.created.v1&isRead=false`
- Auth: `Authorization: Bearer <JWT>`
- Returns only notifications from authenticated `userUuid`
- Optional filters:
  - `type`
  - `isRead`

## Local Run

1. Start infrastructure:

```bash
docker compose up -d postgres rabbitmq
```

2. Start api and notifications:

```bash
pnpm start:dev:gateway
pnpm start:dev:notifications
```
