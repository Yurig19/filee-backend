import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';
import { RoleType } from '../enums/role-type.enum';
import { RoleName } from '../value-objects/role-name.vo';

export class RoleEntity {
  private constructor(
    public readonly uuid: string,
    private _name: RoleName,
    private _type: RoleType,
    public readonly createdAt: Date,
    public updatedAt: Date,
    public deletedAt: Date | null
  ) {}

  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  static create(data: {
    name: string;
    type: string;
  }): RoleEntity {
    if (!data.type || data.type.trim().length === 0) {
      throw new DomainValidationError('Role type cannot be empty');
    }

    if (data.type.length > 100) {
      throw new DomainValidationError('Role type cannot exceed 100 characters');
    }

    if (/\s/.test(data.type)) {
      throw new DomainValidationError(
        'Role type cannot contain spaces. Use underscores for multiple words'
      );
    }

    const typeRegex = /^[A-Z0-9_]+$/;
    if (!typeRegex.test(data.type.toUpperCase())) {
      throw new DomainValidationError(
        'Role type must contain only uppercase letters, numbers, and underscores (e.g., ADMIN, SUPER_ADMIN)'
      );
    }

    const roleName = RoleName.create(data.name);
    const roleType = RoleEntity.parseRoleType(data.type);

    return new RoleEntity(
      crypto.randomUUID(),
      roleName,
      roleType,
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
    type: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
  }): RoleEntity {
    const roleName = RoleName.create(data.name);
    const roleType = RoleEntity.parseRoleType(data.type);

    return new RoleEntity(
      data.uuid,
      roleName,
      roleType,
      data.createdAt,
      data.updatedAt,
      data.deletedAt
    );
  }

  /**
   * Executes parseRoleType.
   * @param type Input parameter for parseRoleType.
   * @returns The result of parseRoleType.
   */
  private static parseRoleType(type: string): RoleType {
    const upperType = type ? type.toUpperCase() : '';

    if (Object.values(RoleType).includes(upperType as RoleType)) {
      return upperType as RoleType;
    }

    return upperType as RoleType;
  }

  /**
   * Executes updateName.
   * @param name Input parameter for updateName.
   * @returns The result of updateName.
   */
  updateName(name: string): void {
    this._name = RoleName.create(name);
    this.updatedAt = new Date();
  }

  /**
   * Executes softDelete.
   * @returns The result of softDelete.
   */
  softDelete(): void {
    if (this.deletedAt !== null) {
      throw new DomainValidationError('Role is already deleted');
    }
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Executes restore.
   * @returns The result of restore.
   */
  restore(): void {
    if (this.deletedAt === null) {
      throw new DomainValidationError('Role is not deleted');
    }
    this.deletedAt = null;
    this.updatedAt = new Date();
  }

  /**
   * Executes isAdmin.
   * @returns The result of isAdmin.
   */
  isAdmin(): boolean {
    return this._type === RoleType.ADMIN || this._type === RoleType.SUPER_ADMIN;
  }

  /**
   * Executes isSuperAdmin.
   * @returns The result of isSuperAdmin.
   */
  isSuperAdmin(): boolean {
    return this._type === RoleType.SUPER_ADMIN;
  }

  /**
   * Executes isManager.
   * @returns The result of isManager.
   */
  isManager(): boolean {
    return this._type === RoleType.MANAGER;
  }

  /**
   * Executes isEmployee.
   * @returns The result of isEmployee.
   */
  isEmployee(): boolean {
    return this._type === RoleType.EMPLOYEE;
  }

  /**
   * Executes isUser.
   * @returns The result of isUser.
   */
  isUser(): boolean {
    return this._type === RoleType.USER;
  }

  /**
   * Executes isGuest.
   * @returns The result of isGuest.
   */
  isGuest(): boolean {
    return this._type === RoleType.GUEST;
  }

  /**
   * Executes isDeleted.
   * @returns The result of isDeleted.
   */
  isDeleted(): boolean {
    return this.deletedAt !== null;
  }

  /**
   * Executes isActive.
   * @returns The result of isActive.
   */
  isActive(): boolean {
    return this.deletedAt === null;
  }

  /**
   * Executes hasHigherOrEqualPermissionThan.
   * @param otherRole Input parameter for hasHigherOrEqualPermissionThan.
   * @returns The result of hasHigherOrEqualPermissionThan.
   */
  hasHigherOrEqualPermissionThan(otherRole: RoleEntity): boolean {
    const hierarchy = {
      [RoleType.SUPER_ADMIN]: 100,
      [RoleType.ADMIN]: 90,
      [RoleType.MANAGER]: 70,
      [RoleType.EMPLOYEE]: 50,
      [RoleType.USER]: 30,
      [RoleType.GUEST]: 10,
    };

    const thisLevel = hierarchy[this._type] || 0;
    const otherLevel = hierarchy[otherRole._type] || 0;

    return thisLevel >= otherLevel;
  }

  /**
   * Executes canManageRole.
   * @param targetRole Input parameter for canManageRole.
   * @returns The result of canManageRole.
   */
  canManageRole(targetRole: RoleEntity): boolean {
    if (this.isSuperAdmin()) {
      return true;
    }

    if (this.isAdmin() && !targetRole.isSuperAdmin()) {
      return this.hasHigherOrEqualPermissionThan(targetRole);
    }

    if (this.isManager()) {
      return (
        targetRole.isEmployee() || targetRole.isUser() || targetRole.isGuest()
      );
    }

    return false;
  }

  get name(): string {
    return this._name.value;
  }

  get type(): RoleType {
    return this._type;
  }

  get displayName(): string {
    return this._name.displayFormat;
  }
}
