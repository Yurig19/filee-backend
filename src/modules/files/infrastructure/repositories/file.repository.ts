import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { File } from 'generated/prisma/client';
import { IFileRepository } from '../../domain/interfaces/file-repository.interface';

@Injectable()
export class FileRepository implements IFileRepository {
  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  async create(data: {
    filename?: string;
    mimetype?: string;
    key?: string;
    path?: string;
    size?: number;
    isPrivate?: boolean;
    storage?: string;
    userUuid?: string;
  }): Promise<File> {
    const { userUuid, ...rest } = data;
    return prisma.file.create({
      data: {
        ...rest,
        ...(userUuid
          ? { user: { connect: { uuid: userUuid } } }
          : {}),
      },
    });
  }

  /**
   * Executes findUnique.
   * @param uuid Input parameter for findUnique.
   * @returns The result of findUnique.
   */
  async findUnique(uuid: string): Promise<File | null> {
    return prisma.file.findUnique({
      where: { uuid },
    });
  }

  /**
   * Executes updateDeletedAt.
   * @param uuid Input parameter for updateDeletedAt.
   * @returns The result of updateDeletedAt.
   */
  async updateDeletedAt(uuid: string): Promise<File> {
    return prisma.file.update({
      where: { uuid },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Executes delete.
   * @param uuid Input parameter for delete.
   * @returns The result of delete.
   */
  async delete(uuid: string): Promise<void> {
    await prisma.file.delete({ where: { uuid } });
  }
}
