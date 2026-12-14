import { defineConfig } from 'vitest/config';

// One Vitest run for client, shared and server tests (ADR-0019: Vitest + Fastify inject replace xUnit).
export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tests/server/**/*.test.ts'],
    environment: 'node',
  },
});
