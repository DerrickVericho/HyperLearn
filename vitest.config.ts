import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['tes/**/*.test.ts', 'src/**/*.test.ts'] } });
