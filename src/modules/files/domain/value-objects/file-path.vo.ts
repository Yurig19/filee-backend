import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';

export class FilePath {
  private constructor(private readonly _value: string) {}

  /**
   * Executes create.
   * @param path Input parameter for create.
   * @returns The result of create.
   */
  static create(path: string): FilePath {
    if (!path || path.trim().length === 0) {
      throw new DomainValidationError('File path cannot be empty');
    }

    const trimmedPath = path.trim();

    if (trimmedPath.includes('..')) {
      throw new DomainValidationError(
        'File path cannot contain parent directory references (..)'
      );
    }

    if (trimmedPath.includes('\\')) {
      throw new DomainValidationError('File path must use forward slashes (/)');
    }

    return new FilePath(trimmedPath);
  }

  get value(): string {
    return this._value;
  }

  get directory(): string {
    const lastSlashIndex = this._value.lastIndexOf('/');
    return lastSlashIndex > 0 ? this._value.substring(0, lastSlashIndex) : '/';
  }

  get filename(): string {
    const lastSlashIndex = this._value.lastIndexOf('/');
    return lastSlashIndex >= 0
      ? this._value.substring(lastSlashIndex + 1)
      : this._value;
  }

  /**
   * Executes equals.
   * @param other Input parameter for equals.
   * @returns The result of equals.
   */
  equals(other: FilePath): boolean {
    return this._value === other._value;
  }
}
