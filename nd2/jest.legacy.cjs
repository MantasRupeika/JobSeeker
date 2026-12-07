const path = require('node:path');
module.exports = {
  rootDir: path.resolve(__dirname, '..'),
  testEnvironment: 'node',
  testMatch: ['<rootDir>/backend/tests/**/*.test.js']
};
