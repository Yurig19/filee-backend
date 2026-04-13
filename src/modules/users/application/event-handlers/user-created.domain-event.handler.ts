import { randomUUID } from 'node:crypto';
import { UserCreatedEventPayload } from '@/core/messaging/contracts/user-created.event';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { UserCreatedDomainEvent } from '../../domain/events/user-created.domain-event';
import { UsersEventsPublisher } from '../services/users-events.publisher';

@EventsHandler(UserCreatedDomainEvent)
export class UserCreatedDomainEventHandler
  implements IEventHandler<UserCreatedDomainEvent>
{
  constructor(private readonly usersEventsPublisher: UsersEventsPublisher) {}

  async handle(event: UserCreatedDomainEvent): Promise<void> {
    const eventPayload: UserCreatedEventPayload = {
      eventId: randomUUID(),
      eventType: 'user.created.v1',
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      source: 'api-gateway',
      correlationId: randomUUID(),
      causationId: null,
      userUuid: event.userUuid,
      name: event.name,
      email: event.email,
      role: event.role,
      roleUuid: event.roleUuid,
      createdAt: event.createdAt,
    };

    await this.usersEventsPublisher.publishUserCreated(eventPayload);
  }
}
