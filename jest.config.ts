import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  automock: false,
  clearMocks: true,
  resetMocks: true,
};

export default config;
