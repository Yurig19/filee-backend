import { File } from 'generated/prisma/client';

/**
 * Represents the IFileRepository contract.
 */
export interface IFileRepository {
  create(data: {
    filename?: string;
    mimetype?: string;
    key?: string;
    path?: string;
    size?: number;
    isPrivate?: boolean;
    storage?: string;
    userUuid?: string;
  }): Promise<File>;

  findUnique(uuid: string): Promise<File | null>;

  updateDeletedAt(uuid: string): Promise<File>;

  delete(uuid: string): Promise<void>;
}
