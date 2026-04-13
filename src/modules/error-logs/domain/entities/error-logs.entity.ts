import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';
import { HttpMethod } from '../enums/http-method.enum';
import { IpAddress } from '../object-values/ip-address.vo';
import { UserAgent } from '../object-values/user-agent.vo';

export class ErrorLogEntity {
  private constructor(
    public readonly uuid: string,
    private _error: string,
    private _statusCode: number,
    private _statusText: string,
    private _method: HttpMethod,
    private _path: string,
    private _ip: IpAddress,
    private _userAgent: UserAgent,
    public readonly createdAt: Date
  ) {}

  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  static create(data: {
    error: string;
    statusCode: number;
    statusText: string;
    method: string;
    path: string;
    ip: string;
    userAgent: string;
  }): ErrorLogEntity {
    if (!data.error || data.error.trim().length === 0) {
      throw new DomainValidationError('Error message cannot be empty');
    }

    if (!data.statusCode || data.statusCode < 100 || data.statusCode > 599) {
      throw new DomainValidationError(
        'Status code must be between 100 and 599'
      );
    }

    if (!data.path || data.path.trim().length === 0) {
      throw new DomainValidationError('Path cannot be empty');
    }

    const httpMethod = ErrorLogEntity.parseHttpMethod(data.method);
    const ipAddress = IpAddress.create(data.ip);
    const userAgent = UserAgent.create(data.userAgent);

    return new ErrorLogEntity(
      crypto.randomUUID(),
      data.error.trim(),
      data.statusCode,
      data.statusText.trim(),
      httpMethod,
      data.path.trim(),
      ipAddress,
      userAgent,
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
    error: string;
    statusCode: number;
    statusText: string;
    method: string;
    path: string;
    ip: string;
    userAgent: string;
    createdAt: Date;
  }): ErrorLogEntity {
    const httpMethod = ErrorLogEntity.parseHttpMethod(data.method);
    const ipAddress = IpAddress.create(data.ip);
    const userAgent = UserAgent.create(data.userAgent);

    return new ErrorLogEntity(
      data.uuid,
      data.error,
      data.statusCode,
      data.statusText,
      httpMethod,
      data.path,
      ipAddress,
      userAgent,
      data.createdAt
    );
  }

  /**
   * Executes parseHttpMethod.
   * @param method Input parameter for parseHttpMethod.
   * @returns The result of parseHttpMethod.
   */
  private static parseHttpMethod(method: string): HttpMethod {
    const upperMethod = method ? method.toUpperCase() : '';

    if (Object.values(HttpMethod).includes(upperMethod as HttpMethod)) {
      return upperMethod as HttpMethod;
    }

    return HttpMethod.UNKNOWN;
  }

  /**
   * Executes isServerError.
   * @returns The result of isServerError.
   */
  isServerError(): boolean {
    return this._statusCode >= 500 && this._statusCode < 600;
  }

  /**
   * Executes isClientError.
   * @returns The result of isClientError.
   */
  isClientError(): boolean {
    return this._statusCode >= 400 && this._statusCode < 500;
  }

  /**
   * Executes isNotFound.
   * @returns The result of isNotFound.
   */
  isNotFound(): boolean {
    return this._statusCode === 404;
  }

  /**
   * Executes isUnauthorized.
   * @returns The result of isUnauthorized.
   */
  isUnauthorized(): boolean {
    return this._statusCode === 401;
  }

  /**
   * Executes isForbidden.
   * @returns The result of isForbidden.
   */
  isForbidden(): boolean {
    return this._statusCode === 403;
  }

  /**
   * Executes isInternalServerError.
   * @returns The result of isInternalServerError.
   */
  isInternalServerError(): boolean {
    return this._statusCode === 500;
  }

  get error(): string {
    return this._error;
  }

  get statusCode(): number {
    return this._statusCode;
  }

  get statusText(): string {
    return this._statusText;
  }

  get method(): HttpMethod {
    return this._method;
  }

  get path(): string {
    return this._path;
  }

  get ip(): string {
    return this._ip.value;
  }

  get userAgent(): string {
    return this._userAgent.value;
  }

  get browser(): string {
    return this._userAgent.browser;
  }

  get platform(): string {
    return this._userAgent.platform;
  }
}
