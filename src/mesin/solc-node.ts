// Hanya untuk tes otomatis. Halaman web memakai solc-browser.ts.
import { createRequire } from 'node:module';
import type { Solc } from './compiler';

const solc = createRequire(import.meta.url)('solc');

export const solcNode: Solc = async (input) => solc.compile(input);
