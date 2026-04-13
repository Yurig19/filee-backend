import type { Config } from 'jest';
import sharedConfig from './jest.shared.config';

const e2eConfig: Config = {
  ...sharedConfig,
  displayName: 'e2e',
  coverageDirectory: 'coverage/e2e',
  testMatch: ['<rootDir>/src/modules/**/http/**/*.spec.ts'],
};

export default e2eConfig;
