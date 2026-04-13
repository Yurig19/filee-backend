import type { Config } from 'jest';
import sharedConfig from './jest.shared.config';

const unitConfig: Config = {
  ...sharedConfig,
  displayName: 'unit',
  coverageDirectory: 'coverage/unit',
  testMatch: [
    '<rootDir>/src/core/**/*.spec.ts',
    '<rootDir>/src/modules/**/application/services/*.spec.ts',
  ],
};

export default unitConfig;
