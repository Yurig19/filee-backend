import type { Config } from 'jest';

const jestConfig: Config = {
  rootDir: '.',
  coverageDirectory: 'coverage',
  projects: [
    '<rootDir>/jest.unit.config.ts',
    '<rootDir>/jest.integration.config.ts',
    '<rootDir>/jest.e2e.config.ts',
    '<rootDir>/jest.messaging.config.ts',
  ],
};

export default jestConfig;
