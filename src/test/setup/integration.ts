import { AppConfigModule } from '@/core/config/env';
import { ModuleMetadata } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { setupTestEnv } from './test-env';

setupTestEnv();

/**
 * Creates a TestingModule with the shared test environment already initialized.
 * @param metadata Input parameter for createIntegrationModule.
 * @returns The compiled testing module.
 */
export const createIntegrationModule = async (
  metadata: ModuleMetadata
): Promise<TestingModule> => {
  return Test.createTestingModule({
    ...metadata,
    imports: [AppConfigModule, ...(metadata.imports ?? [])],
  }).compile();
};
