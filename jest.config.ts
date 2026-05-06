import type { Config } from "jest";

const config: Config = {
  testEnvironment: "node",
  testMatch: ["**/__tests__/**/*.spec.ts", "**/__tests__/**/*.spec.tsx"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json"],
  transform: { "^.+\\.(t|j)sx?$": "@swc/jest" },
  extensionsToTreatAsEsm: [".ts", ".tsx"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
    "^@server/(.*)$": "<rootDir>/src/server/$1",
    "^@client/(.*)$": "<rootDir>/src/client/$1",
    "^@shared/(.*)$": "<rootDir>/src/shared/$1",
  },
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/**/__tests__/**",
    "!src/client/main.tsx",
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov", "html", "text-summary", "json-summary"],
};

export default config;
