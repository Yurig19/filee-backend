import type { Config } from 'jest';
import sharedConfig from './jest.shared.config';

const integrationConfig: Config = {
  ...sharedConfig,
  displayName: 'integration',
  coverageDirectory: 'coverage/integration',
  globalSetup: '<rootDir>/src/test/setup/testcontainer.setup.ts',
  globalTeardown: '<rootDir>/src/test/setup/testcontainer.teardown.ts',
  testMatch: ['<rootDir>/src/modules/**/application/**/*.spec.ts'],
  testPathIgnorePatterns: ['/application/services/'],
};

export default integrationConfig;
