import {
  checkPassword,
  generateHashPassword,
} from '@/core/security/helpers/password.helper';
import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';

export class Password {
  private constructor(private readonly _hashedValue: string) {}

  /**
   * Executes create.
   * @param plainPassword Input parameter for create.
   * @returns The result of create.
   */
  static async create(plainPassword: string): Promise<Password> {
    if (!plainPassword) {
      throw new DomainValidationError('Password cannot be empty');
    }

    if (plainPassword.length < 8 || plainPassword.length > 128) {
      throw new DomainValidationError(
        'Password must be between 8 and 128 characters'
      );
    }

    if (!/[A-Z]/.test(plainPassword)) {
      throw new DomainValidationError(
        'Password must contain at least one uppercase letter'
      );
    }
    if (!/[a-z]/.test(plainPassword)) {
      throw new DomainValidationError(
        'Password must contain at least one lowercase letter'
      );
    }
    if (!/[0-9]/.test(plainPassword)) {
      throw new DomainValidationError(
        'Password must contain at least one number'
      );
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(plainPassword)) {
      throw new DomainValidationError(
        'Password must contain at least one special character'
      );
    }

    if (Password.hasSequentialNumbers(plainPassword)) {
      throw new DomainValidationError(
        'Password cannot contain sequential numbers (e.g., 123, 321, 111)'
      );
    }

    if (Password.hasKeyboardSequence(plainPassword)) {
      throw new DomainValidationError(
        'Password cannot contain keyboard sequences (e.g., qwerty, asdf)'
      );
    }

    if (Password.hasRepeatingCharacters(plainPassword)) {
      throw new DomainValidationError(
        'Password cannot contain more than 2 identical consecutive characters (e.g., aaa, 111)'
      );
    }

    const commonPasswords = [
      'Password123!',
      'Admin@123',
      'Qwerty123!',
      'Welcome123!',
      'Abc123!@#',
      'Test@123',
      'User@123',
    ];
    if (commonPasswords.includes(plainPassword)) {
      throw new DomainValidationError(
        'This password is too common. Please choose another one'
      );
    }

    const hashedPassword = await generateHashPassword(plainPassword);
    return new Password(hashedPassword);
  }

  /**
   * Executes fromHash.
   * @param hashedPassword Input parameter for fromHash.
   * @returns The result of fromHash.
   */
  static fromHash(hashedPassword: string): Password {
    return new Password(hashedPassword);
  }

  /**
   * Executes matches.
   * @param plainPassword Input parameter for matches.
   * @returns The result of matches.
   */
  async matches(plainPassword: string): Promise<boolean> {
    return checkPassword(plainPassword, this._hashedValue);
  }

  get value(): string {
    return this._hashedValue;
  }

  /**
   * Executes hasSequentialNumbers.
   * @param password Input parameter for hasSequentialNumbers.
   * @returns The result of hasSequentialNumbers.
   */
  private static hasSequentialNumbers(password: string): boolean {
    const ascendingSequences = [
      '0123',
      '1234',
      '2345',
      '3456',
      '4567',
      '5678',
      '6789',
    ];

    const descendingSequences = [
      '9876',
      '8765',
      '7654',
      '6543',
      '5432',
      '4321',
      '3210',
    ];

    const repeatingSequences = [
      '000',
      '111',
      '222',
      '333',
      '444',
      '555',
      '666',
      '777',
      '888',
      '999',
    ];

    const allSequences = [
      ...ascendingSequences,
      ...descendingSequences,
      ...repeatingSequences,
    ];

    for (const sequence of allSequences) {
      if (password.includes(sequence)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Executes hasKeyboardSequence.
   * @param password Input parameter for hasKeyboardSequence.
   * @returns The result of hasKeyboardSequence.
   */
  private static hasKeyboardSequence(password: string): boolean {
    const keyboardSequences = [
      'qwer',
      'wert',
      'erty',
      'rtyu',
      'tyui',
      'yuio',
      'uiop',

      'asdf',
      'sdfg',
      'dfgh',
      'fghj',
      'ghjk',
      'hjkl',

      'zxcv',
      'xcvb',
      'cvbn',
      'vbnm',

      'rewq',
      'trew',
      'ytre',
      'fdsa',
      'gfds',
    ];

    const lowerPassword = password.toLowerCase();

    for (const sequence of keyboardSequences) {
      if (lowerPassword.includes(sequence)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Executes hasRepeatingCharacters.
   * @param password Input parameter for hasRepeatingCharacters.
   * @returns The result of hasRepeatingCharacters.
   */
  private static hasRepeatingCharacters(password: string): boolean {
    const repeatingPattern = /(.)\1{2,}/;
    return repeatingPattern.test(password);
  }
}
