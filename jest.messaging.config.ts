import type { Config } from 'jest';
import sharedConfig from './jest.shared.config';

const messagingConfig: Config = {
  ...sharedConfig,
  displayName: 'messaging',
  coverageDirectory: 'coverage/messaging',
  globalSetup: '<rootDir>/src/test/setup/testcontainer-full.setup.ts',
  globalTeardown: '<rootDir>/src/test/setup/testcontainer-full.teardown.ts',
  testMatch: [
    '<rootDir>/src/modules/**/infrastructure/messaging/*.e2e-spec.ts',
  ],
  testTimeout: 30000,
};

export default messagingConfig;
