import type { Config } from 'jest';
import sharedConfig from './jest.shared.config';

const e2eConfig: Config = {
  ...sharedConfig,
  displayName: 'e2e',
  coverageDirectory: 'coverage/e2e',
  globalSetup: '<rootDir>/src/test/setup/testcontainer.setup.ts',
  globalTeardown: '<rootDir>/src/test/setup/testcontainer.teardown.ts',
  testMatch: ['<rootDir>/src/modules/**/http/**/*.spec.ts'],
};

export default e2eConfig;
