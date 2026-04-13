import type { Config } from 'jest';
import sharedConfig from './jest.shared.config';

const distributedConfig: Config = {
  ...sharedConfig,
  displayName: 'distributed',
  coverageDirectory: 'coverage/distributed',
  testMatch: [
    '<rootDir>/src/modules/**/application/services/*events*.spec.ts',
    '<rootDir>/src/modules/notifications/application/use-cases/**/*.spec.ts',
    '<rootDir>/src/modules/notifications/infrastructure/messaging/**/*.spec.ts',
  ],
};

export default distributedConfig;
