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
  const { AppConfigModule } = require('@/core/config/env');
  const {
    ObservabilityModule,
  } = require('@/core/observability/observability.module');
  const {
    EventContractsModule,
  } = require('@/core/messaging/contracts/event-contracts.module');

  return Test.createTestingModule({
    ...metadata,
    imports: [
      AppConfigModule,
      ObservabilityModule,
      EventContractsModule,
      ...(metadata.imports ?? []),
    ],
  }).compile();
};
