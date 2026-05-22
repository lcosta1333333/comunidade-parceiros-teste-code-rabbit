const nextJest = require('next/jest');

const createJestConfig = nextJest({
  dir: './',
});

const config = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testPathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/.next/',
    '<rootDir>/.claude/',
    '<rootDir>/node_modules_corrupted_.*'
  ],
  modulePathIgnorePatterns: [
    '<rootDir>/node_modules_corrupted_.*',
    '<rootDir>/.claude/'
  ],
};

module.exports = createJestConfig(config);
