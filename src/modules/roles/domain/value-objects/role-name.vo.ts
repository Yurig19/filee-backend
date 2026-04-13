import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';

export class RoleName {
  private constructor(private readonly _value: string) {}

  /**
   * Executes create.
   * @param name Input parameter for create.
   * @returns The result of create.
   */
  static create(name: string): RoleName {
    if (!name || name.trim().length === 0) {
      throw new DomainValidationError('Role name cannot be empty');
    }

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      throw new DomainValidationError(
        'Role name must have at least 2 characters'
      );
    }

    if (trimmedName.length > 100) {
      throw new DomainValidationError('Role name cannot exceed 100 characters');
    }

    if (/^\d+$/.test(trimmedName)) {
      throw new DomainValidationError('Role name cannot contain only numbers');
    }

    return new RoleName(trimmedName);
  }

  get value(): string {
    return this._value;
  }

  get displayFormat(): string {
    return this._value
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  get slug(): string {
    return this._value
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
  }

  /**
   * Executes equals.
   * @param other Input parameter for equals.
   * @returns The result of equals.
   */
  equals(other: RoleName): boolean {
    return this._value.toLowerCase() === other._value.toLowerCase();
  }
}
