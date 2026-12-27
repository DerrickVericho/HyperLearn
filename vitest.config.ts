import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['tes/**/*.test.ts', 'src/**/*.test.ts'],
  // Kompilasi Solidity pertama bisa lewat 5 detik kalau laptop sedang sibuk.
  testTimeout: 30_000,
} });
