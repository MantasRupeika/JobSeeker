const path = require('node:path');
module.exports = {
  rootDir: path.resolve(__dirname, '..'),
  testEnvironment: 'node',
  testMatch: ['<rootDir>/nd2/tests/**/*.test.cjs'],
  clearMocks: true,
  collectCoverage: true,
  collectCoverageFrom: [
    'backend/routes/jobs.js', 'backend/routes/cv.js', 'backend/validation/cv.js',
    'backend/refactoring/**/*.js'
  ],
  coverageDirectory: process.env.ND2_COVERAGE_DIR || '<rootDir>/nd2/runs/current/coverage',
  coverageReporters: ['text', 'json', 'json-summary', 'html', 'lcov'],
  coverageThreshold: { global: { statements: 80, branches: 80, functions: 80, lines: 80 } }
};
