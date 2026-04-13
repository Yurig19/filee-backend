import { DomainConflictError } from '@/core/errors/domain/domain-conflict.error';
import { DomainValidationError } from '@/core/errors/domain/domain-validation.error';
import { FileStorageEnum } from '../enums/file.enum';
import { FilePath } from '../value-objects/file-path.vo';
import { FileSize } from '../value-objects/file-size.vo';

export class FileEntity {
  private constructor(
    public readonly uuid: string,
    private _filename: string,
    private _mimetype: string,
    private _key: string,
    private _path: FilePath,
    private _size: FileSize,
    private _isPrivate: boolean,
    private _storage: FileStorageEnum,
    private _userUuid: string | null,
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
    filename: string;
    mimetype: string;
    key: string;
    path: string;
    size: number;
    isPrivate?: boolean;
    storage?: FileStorageEnum;
    userUuid?: string;
  }): FileEntity {
    if (!data.filename || data.filename.trim().length === 0) {
      throw new DomainValidationError('Filename cannot be empty');
    }

    if (!data.mimetype || data.mimetype.trim().length === 0) {
      throw new DomainValidationError('Mimetype cannot be empty');
    }

    if (!data.key || data.key.trim().length === 0) {
      throw new DomainValidationError('Key cannot be empty');
    }

    const filePath = FilePath.create(data.path);
    const fileSize = FileSize.create(data.size);

    return new FileEntity(
      crypto.randomUUID(),
      data.filename.trim(),
      data.mimetype.trim(),
      data.key.trim(),
      filePath,
      fileSize,
      data.isPrivate ?? false,
      data.storage ?? FileStorageEnum.LOCAL,
      data.userUuid || null,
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
    filename: string;
    mimetype: string;
    key: string;
    path: string;
    size: number;
    isPrivate: boolean;
    storage: FileStorageEnum;
    userUuid: string | null;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
  }): FileEntity {
    return new FileEntity(
      data.uuid,
      data.filename,
      data.mimetype,
      data.key,
      FilePath.create(data.path),
      FileSize.create(data.size),
      data.isPrivate,
      data.storage,
      data.userUuid,
      data.createdAt,
      data.updatedAt,
      data.deletedAt
    );
  }

  /**
   * Executes updateMetadata.
   * @param filename Input parameter for updateMetadata.
   * @param mimetype Input parameter for updateMetadata.
   * @returns The result of updateMetadata.
   */
  updateMetadata(filename?: string, mimetype?: string): void {
    if (filename && filename.trim().length > 0) {
      this._filename = filename.trim();
      this.updatedAt = new Date();
    }

    if (mimetype && mimetype.trim().length > 0) {
      this._mimetype = mimetype.trim();
      this.updatedAt = new Date();
    }
  }

  /**
   * Executes makePrivate.
   * @returns The result of makePrivate.
   */
  makePrivate(): void {
    if (this._isPrivate) {
      throw new DomainConflictError('File is already private');
    }
    this._isPrivate = true;
    this.updatedAt = new Date();
  }

  /**
   * Executes makePublic.
   * @returns The result of makePublic.
   */
  makePublic(): void {
    if (!this._isPrivate) {
      throw new DomainConflictError('File is already public');
    }
    this._isPrivate = false;
    this.updatedAt = new Date();
  }

  /**
   * Executes softDelete.
   * @returns The result of softDelete.
   */
  softDelete(): void {
    if (this.deletedAt !== null) {
      throw new DomainConflictError('File is already deleted');
    }
    this.deletedAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Executes assignToUser.
   * @param userUuid Input parameter for assignToUser.
   * @returns The result of assignToUser.
   */
  assignToUser(userUuid: string): void {
    if (!userUuid || userUuid.trim().length === 0) {
      throw new DomainValidationError('User UUID cannot be empty');
    }
    this._userUuid = userUuid;
    this.updatedAt = new Date();
  }

  /**
   * Executes removeUserAssociation.
   * @returns The result of removeUserAssociation.
   */
  removeUserAssociation(): void {
    this._userUuid = null;
    this.updatedAt = new Date();
  }

  /**
   * Executes isDeleted.
   * @returns The result of isDeleted.
   */
  isDeleted(): boolean {
    return this.deletedAt !== null;
  }

  /**
   * Executes isPrivate.
   * @returns The result of isPrivate.
   */
  isPrivate(): boolean {
    return this._isPrivate;
  }

  /**
   * Executes hasOwner.
   * @returns The result of hasOwner.
   */
  hasOwner(): boolean {
    return this._userUuid !== null;
  }

  /**
   * Executes isOwnedBy.
   * @param userUuid Input parameter for isOwnedBy.
   * @returns The result of isOwnedBy.
   */
  isOwnedBy(userUuid: string): boolean {
    return this._userUuid === userUuid;
  }

  /**
   * Executes isLargerThan.
   * @param sizeInBytes Input parameter for isLargerThan.
   * @returns The result of isLargerThan.
   */
  isLargerThan(sizeInBytes: number): boolean {
    return this._size.value > sizeInBytes;
  }

  get filename(): string {
    return this._filename;
  }

  get mimetype(): string {
    return this._mimetype;
  }

  get key(): string {
    return this._key;
  }

  get path(): string {
    return this._path.value;
  }

  get size(): number {
    return this._size.value;
  }

  get sizeFormatted(): string {
    return this._size.formatted;
  }

  get storage(): FileStorageEnum {
    return this._storage;
  }

  get userUuid(): string | null {
    return this._userUuid;
  }
}
