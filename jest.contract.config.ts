import type { Config } from 'jest';
import sharedConfig from './jest.shared.config';

const contractConfig: Config = {
  ...sharedConfig,
  displayName: 'contracts',
  coverageDirectory: 'coverage/contracts',
  testMatch: ['<rootDir>/src/core/messaging/contracts/**/*.spec.ts'],
};

export default contractConfig;
