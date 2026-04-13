import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';

export class FileSize {
  private constructor(private readonly _value: number) {}

  /**
   * Executes create.
   * @param sizeInBytes Input parameter for create.
   * @returns The result of create.
   */
  static create(sizeInBytes: number): FileSize {
    if (sizeInBytes < 0) {
      throw new DomainValidationError('File size cannot be negative');
    }

    if (!Number.isInteger(sizeInBytes)) {
      throw new DomainValidationError('File size must be an integer');
    }

    const MAX_SIZE = 500 * 1024 * 1024;
    if (sizeInBytes > MAX_SIZE) {
      throw new DomainValidationError(
        `File size cannot exceed ${MAX_SIZE} bytes (500MB)`
      );
    }

    return new FileSize(sizeInBytes);
  }

  get value(): number {
    return this._value;
  }

  get formatted(): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = this._value;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(2)} ${units[unitIndex]}`;
  }

  /**
   * Executes isLargerThan.
   * @param other Input parameter for isLargerThan.
   * @returns The result of isLargerThan.
   */
  isLargerThan(other: FileSize): boolean {
    return this._value > other._value;
  }

  /**
   * Executes isSmallerThan.
   * @param other Input parameter for isSmallerThan.
   * @returns The result of isSmallerThan.
   */
  isSmallerThan(other: FileSize): boolean {
    return this._value < other._value;
  }

  /**
   * Executes equals.
   * @param other Input parameter for equals.
   * @returns The result of equals.
   */
  equals(other: FileSize): boolean {
    return this._value === other._value;
  }
}
