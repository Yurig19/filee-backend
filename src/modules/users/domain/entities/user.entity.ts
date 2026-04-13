import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';
import { AggregateRoot } from '@nestjs/cqrs';
import { UserStatusEnum } from '../enums/user-status.enum';
import { Email } from '../value-objects/email.vo';
import { Password } from '../value-objects/password.vo';

export class UserEntity extends AggregateRoot {
  private constructor(
    public readonly uuid: string,
    private _name: string,
    private _email: Email,
    private _password: Password,
    private _roleUuid: string,
    private _status: UserStatusEnum,
    public readonly createdAt: Date,
    public updatedAt: Date,
    public deletedAt: Date | null
  ) {
    super();
  }

  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  static async create(data: {
    name: string;
    email: string;
    password: string;
    roleUuid: string;
  }): Promise<UserEntity> {
    if (!data.name || data.name.trim().length < 2) {
      throw new DomainValidationError('Name must have at least 2 characters');
    }

    const email = Email.create(data.email);
    const password = await Password.create(data.password);

    return new UserEntity(
      crypto.randomUUID(),
      data.name.trim(),
      email,
      password,
      data.roleUuid,
      UserStatusEnum.ACTIVE,
      new Date(),
      new Date(),
      null
    );
  }

  /**
   * Executes reconstitute.
   * @param data Input parameter for reconstitute.
   * @returns The result of reconstitute.
   */
  static reconstitute(data: {
    uuid: string;
    name: string;
    email: string;
    hashedPassword: string;
    roleUuid: string;
    status: UserStatusEnum;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
  }): UserEntity {
    return new UserEntity(
      data.uuid,
      data.name,
      Email.create(data.email),
      Password.fromHash(data.hashedPassword),
      data.roleUuid,
      data.status,
      data.createdAt,
      data.updatedAt,
      data.deletedAt
    );
  }

  /**
   * Executes updateProfile.
   * @param name Input parameter for updateProfile.
   * @returns The result of updateProfile.
   */
  updateProfile(name: string): void {
    if (!name || name.trim().length < 2) {
      throw new DomainValidationError('Name must have at least 2 characters');
    }
    this._name = name.trim();
    this.updatedAt = new Date();
  }

  /**
   * Executes changePassword.
   * @param currentPassword Input parameter for changePassword.
   * @param newPassword Input parameter for changePassword.
   * @returns The result of changePassword.
   */
  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const matches = await this._password.matches(currentPassword);
    if (!matches) {
      throw new DomainValidationError('Current password is incorrect');
    }
    this._password = await Password.create(newPassword);
    this.updatedAt = new Date();
  }

  /**
   * Executes softDelete.
   * @returns The result of softDelete.
   */
  softDelete(): void {
    if (this.deletedAt !== null) {
      throw new DomainValidationError('User is already deleted');
    }
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Executes activate.
   * @returns The result of activate.
   */
  activate(): void {
    if (this._status === UserStatusEnum.ACTIVE) {
      throw new DomainValidationError('User is already active');
    }
    this._status = UserStatusEnum.ACTIVE;
    this.updatedAt = new Date();
  }

  /**
   * Executes deactivate.
   * @returns The result of deactivate.
   */
  deactivate(): void {
    if (this._status === UserStatusEnum.INACTIVE) {
      throw new DomainValidationError('User is already inactive');
    }
    this._status = UserStatusEnum.INACTIVE;
    this.updatedAt = new Date();
  }

  get name(): string {
    return this._name;
  }

  get email(): string {
    return this._email.value;
  }

  get passwordHash(): string {
    return this._password.value;
  }

  get roleUuid(): string {
    return this._roleUuid;
  }

  get status(): UserStatusEnum {
    return this._status;
  }

  /**
   * Executes isActive.
   * @returns The result of isActive.
   */
  isActive(): boolean {
    return this._status === UserStatusEnum.ACTIVE && this.deletedAt === null;
  }

  /**
   * Executes isDeleted.
   * @returns The result of isDeleted.
   */
  isDeleted(): boolean {
    return this.deletedAt !== null;
  }
}
