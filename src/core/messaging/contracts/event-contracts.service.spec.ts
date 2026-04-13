import { EventContractsService } from './event-contracts.service';

describe('EventContractsService', () => {
  const service = new EventContractsService();

  it('validates user.created.v1 payload', () => {
    const payload = {
      eventId: 'evt-1',
      eventType: 'user.created.v1',
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      source: 'api-gateway',
      correlationId: 'corr-1',
      causationId: null,
      userUuid: 'user-1',
      name: 'John',
      email: 'john@example.com',
      role: null,
      roleUuid: 'role-1',
      createdAt: new Date().toISOString(),
    };

    const result = service.validateUserCreated(payload);
    expect(result.valid).toBeTruthy();
    expect(result.errors).toHaveLength(0);
  });

  it('invalidates user.created.v1 payload when missing required field', () => {
    const payload = {
      eventId: 'evt-1',
      eventType: 'user.created.v1',
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      source: 'api-gateway',
    };

    const result = service.validateUserCreated(payload);
    expect(result.valid).toBeFalsy();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('validates file.created.v1 payload', () => {
    const payload = {
      eventId: 'evt-file-1',
      eventType: 'file.created.v1',
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      source: 'api-gateway',
      correlationId: 'corr-1',
      causationId: null,
      fileUuid: 'file-1',
      filename: 'photo.png',
      mimetype: 'image/png',
      size: 20,
      isPrivate: false,
      storage: 'local',
      userUuid: 'user-1',
      createdAt: new Date().toISOString(),
    };

    const result = service.validateFileCreated(payload);
    expect(result.valid).toBeTruthy();
    expect(result.errors).toHaveLength(0);
  });

  it('invalidates file.created.v1 payload when eventType mismatches', () => {
    const payload = {
      eventId: 'evt-file-1',
      eventType: 'file.created',
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      source: 'api-gateway',
      correlationId: 'corr-1',
      causationId: null,
      fileUuid: 'file-1',
      filename: 'photo.png',
      mimetype: 'image/png',
      size: 20,
      isPrivate: false,
      storage: 'local',
      userUuid: 'user-1',
      createdAt: new Date().toISOString(),
    };

    const result = service.validateFileCreated(payload);
    expect(result.valid).toBeFalsy();
    expect(result.errors).toContain('eventType must be file.created.v1');
  });
});
