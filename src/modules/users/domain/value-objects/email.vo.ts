import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';

export class Email {
  private constructor(private readonly _value: string) {}

  /**
   * Executes create.
   * @param email Input parameter for create.
   * @returns The result of create.
   */
  static create(email: string): Email {
    if (!email) {
      throw new DomainValidationError('Email cannot be empty');
    }

    const trimmedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      throw new DomainValidationError(`Invalid email format: ${email}`);
    }

    return new Email(trimmedEmail);
  }

  get value(): string {
    return this._value;
  }

  /**
   * Executes equals.
   * @param other Input parameter for equals.
   * @returns The result of equals.
   */
  equals(other: Email): boolean {
    return this._value === other._value;
  }
}
