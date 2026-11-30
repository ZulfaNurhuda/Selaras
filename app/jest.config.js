module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/__tests__/integration/',
    '/__tests__/testUtils\\.ts$',
  ],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/api/schema.d.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};
