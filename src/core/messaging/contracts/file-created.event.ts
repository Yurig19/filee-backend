export type FileCreatedEventPayload = {
  eventId: string;
  eventType: 'file.created.v1';
  eventVersion: number;
  occurredAt: string;
  source: 'api-gateway';
  correlationId: string;
  causationId: string | null;
  fileUuid: string;
  filename: string;
  mimetype: string;
  size: number;
  isPrivate: boolean;
  storage: string;
  userUuid: string | null;
  createdAt: string;
};
