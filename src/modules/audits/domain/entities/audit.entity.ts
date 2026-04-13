import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';

export class AuditEntity {
  private constructor(
    public readonly uuid: string,
    private _entity: string | null,
    private _method: string | null,
    private _userUuid: string | null,
    private _oldData: string | null,
    private _newData: string | null,
    private _url: string | null,
    private _ip: string | null,
    private _userAgent: string | null,
    public readonly createdAt: Date
  ) {}

  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  static create(data: {
    entity?: string | null;
    method?: string | null;
    userUuid?: string | null;
    oldData?: string | null;
    newData?: string | null;
    url?: string | null;
    ip?: string | null;
    userAgent?: string | null;
  }): AuditEntity {
    if (!data.entity && !data.method) {
      throw new DomainValidationError(
        'Audit must have at least entity or method'
      );
    }

    return new AuditEntity(
      crypto.randomUUID(),
      data.entity ?? null,
      data.method ?? null,
      data.userUuid ?? null,
      data.oldData ?? null,
      data.newData ?? null,
      data.url ?? null,
      data.ip ?? null,
      data.userAgent ?? null,
      new Date()
    );
  }

  /**
   * Executes reconstitute.
   * @param data Input parameter for reconstitute.
   * @returns The result of reconstitute.
   */
  static reconstitute(data: {
    uuid: string;
    entity: string | null;
    method: string | null;
    userUuid: string | null;
    oldData: string | null;
    newData: string | null;
    url: string | null;
    ip: string | null;
    userAgent: string | null;
    createdAt: Date;
  }): AuditEntity {
    return new AuditEntity(
      data.uuid,
      data.entity,
      data.method,
      data.userUuid,
      data.oldData,
      data.newData,
      data.url,
      data.ip,
      data.userAgent,
      data.createdAt
    );
  }

  get entity(): string | null {
    return this._entity;
  }

  get method(): string | null {
    return this._method;
  }

  get userUuid(): string | null {
    return this._userUuid;
  }

  get oldData(): string | null {
    return this._oldData;
  }

  get newData(): string | null {
    return this._newData;
  }

  get url(): string | null {
    return this._url;
  }

  get ip(): string | null {
    return this._ip;
  }

  get userAgent(): string | null {
    return this._userAgent;
  }
}
