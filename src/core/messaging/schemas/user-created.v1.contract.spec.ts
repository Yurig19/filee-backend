import { EventContractsService } from '../contracts/event-contracts.service';

const validPayload = {
  eventId: '550e8400-e29b-41d4-a716-446655440000',
  eventType: 'user.created.v1' as const,
  eventVersion: 1,
  occurredAt: '2026-04-12T00:00:00.000Z',
  source: 'api-gateway' as const,
  correlationId: '550e8400-e29b-41d4-a716-446655440001',
  causationId: null,
  userUuid: '550e8400-e29b-41d4-a716-446655440002',
  name: 'Jane Doe',
  email: 'jane@example.com',
  role: null,
  roleUuid: '550e8400-e29b-41d4-a716-446655440003',
  createdAt: '2026-04-12T00:00:00.000Z',
};

describe('user.created.v1 schema contract', () => {
  const service = new EventContractsService();

  it('accepts a fully valid payload', () => {
    const result = service.validateUserCreated(validPayload);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('accepts causationId as a non-null string', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      causationId: 'parent-event-id',
    });
    expect(result.valid).toBe(true);
  });

  it('accepts role as a non-null string', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      role: 'admin',
    });
    expect(result.valid).toBe(true);
  });

  const requiredFields = [
    'eventId',
    'eventType',
    'eventVersion',
    'occurredAt',
    'source',
    'correlationId',
    'causationId',
    'userUuid',
    'name',
    'email',
    'role',
    'roleUuid',
    'createdAt',
  ] as const;

  it.each(requiredFields)(
    'rejects payload missing required field "%s"',
    (field) => {
      const { [field]: _removed, ...rest } = validPayload;
      const result = service.validateUserCreated(rest);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    }
  );

  it('rejects additional properties not in the schema', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      unexpectedField: 'should not be here',
    });
    expect(result.valid).toBe(false);
  });

  it('rejects wrong eventType value', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      eventType: 'user.created',
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('eventType must be user.created.v1');
  });

  it('rejects eventVersion other than 1', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      eventVersion: 2,
    });
    expect(result.valid).toBe(false);
  });

  it('rejects source other than api-gateway', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      source: 'notifications-service',
    });
    expect(result.valid).toBe(false);
  });

  it('rejects non-string eventId', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      eventId: 123,
    });
    expect(result.valid).toBe(false);
  });

  it('rejects empty string eventId', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      eventId: '',
    });
    expect(result.valid).toBe(false);
  });

  it('rejects non-string email', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      email: true,
    });
    expect(result.valid).toBe(false);
  });

  it('rejects non-string userUuid', () => {
    const result = service.validateUserCreated({
      ...validPayload,
      userUuid: 42,
    });
    expect(result.valid).toBe(false);
  });

  it('rejects null payload', () => {
    const result = service.validateUserCreated(null);
    expect(result.valid).toBe(false);
  });

  it('rejects non-object payload', () => {
    const result = service.validateUserCreated('invalid-string');
    expect(result.valid).toBe(false);
  });
});
