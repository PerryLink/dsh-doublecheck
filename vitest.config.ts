import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.spec.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // src/ci.ts is the headless CLI entry, exercised end-to-end via its built lib/ci.js
      // by tests/ci.spec.ts; like src/index.ts it is excluded from in-process coverage.
      exclude: ['src/index.ts', 'src/ci.ts'],
      thresholds: {
        statements: 90,
        branches: 80,
        functions: 85,
        lines: 90,
      },
    },
  },
})
