import { EventContractsService } from '../contracts/event-contracts.service';

const validPayload = {
  eventId: '550e8400-e29b-41d4-a716-446655440010',
  eventType: 'file.created.v1' as const,
  eventVersion: 1,
  occurredAt: '2026-04-12T00:00:00.000Z',
  source: 'api-gateway' as const,
  correlationId: '550e8400-e29b-41d4-a716-446655440011',
  causationId: null,
  fileUuid: '550e8400-e29b-41d4-a716-446655440012',
  filename: 'photo.png',
  mimetype: 'image/png',
  size: 204800,
  isPrivate: false,
  storage: 'local',
  userUuid: '550e8400-e29b-41d4-a716-446655440013',
  createdAt: '2026-04-12T00:00:00.000Z',
};

describe('file.created.v1 schema contract', () => {
  const service = new EventContractsService();

  it('accepts a fully valid payload', () => {
    const result = service.validateFileCreated(validPayload);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('accepts null userUuid (file without owner)', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      userUuid: null,
    });
    expect(result.valid).toBe(true);
  });

  it('accepts causationId as a non-null string', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      causationId: 'parent-event-id',
    });
    expect(result.valid).toBe(true);
  });

  it('accepts size of zero', () => {
    const result = service.validateFileCreated({ ...validPayload, size: 0 });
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
    'fileUuid',
    'filename',
    'mimetype',
    'size',
    'isPrivate',
    'storage',
    'userUuid',
    'createdAt',
  ] as const;

  it.each(requiredFields)(
    'rejects payload missing required field "%s"',
    (field) => {
      const { [field]: _removed, ...rest } = validPayload;
      const result = service.validateFileCreated(rest);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    }
  );

  it('rejects additional properties not in the schema', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      unexpectedField: 'should not be here',
    });
    expect(result.valid).toBe(false);
  });

  it('rejects wrong eventType value', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      eventType: 'file.created',
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('eventType must be file.created.v1');
  });

  it('rejects eventVersion other than 1', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      eventVersion: 2,
    });
    expect(result.valid).toBe(false);
  });

  it('rejects source other than api-gateway', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      source: 'notifications-service',
    });
    expect(result.valid).toBe(false);
  });

  it('rejects negative size', () => {
    const result = service.validateFileCreated({ ...validPayload, size: -1 });
    expect(result.valid).toBe(false);
  });

  it('rejects non-boolean isPrivate', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      isPrivate: 'yes',
    });
    expect(result.valid).toBe(false);
  });

  it('rejects non-number size', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      size: '204800',
    });
    expect(result.valid).toBe(false);
  });

  it('rejects empty filename', () => {
    const result = service.validateFileCreated({
      ...validPayload,
      filename: '',
    });
    expect(result.valid).toBe(false);
  });

  it('rejects null payload', () => {
    const result = service.validateFileCreated(null);
    expect(result.valid).toBe(false);
  });
});
