/**
 * Integration tests hit a real API and must keep Node's native fetch and cookies.
 * The jest-expo preset replaces fetch, so these run under their own config.
 */
module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/src/**/*.integration.test.ts"],
  transform: {
    "^.+\\.(t|j)sx?$": ["babel-jest", { presets: ["babel-preset-expo"] }],
  },
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^expo/virtual/env$": "<rootDir>/jest.integration.env.js",
  },
  transformIgnorePatterns: ["/node_modules/"],
};
