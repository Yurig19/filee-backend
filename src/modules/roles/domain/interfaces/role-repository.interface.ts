import { Role } from 'generated/prisma/client';

/**
 * Represents the IRoleRepository contract.
 */
export interface IRoleRepository {
  findByType(type: string): Promise<{ uuid: string } | null>;

  create(data: { name: string; type: string }): Promise<Role>;
}
