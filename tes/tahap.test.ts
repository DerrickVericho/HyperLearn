import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { expect, test } from 'vitest';

// Pembagian tahap di rencana-belajar-hyperliquid.md: 1-6, 7-10, 11-14, 15-17.
const tahapUntuk = (n: number) => (n === 0 ? 0 : n <= 6 ? 1 : n <= 10 ? 2 : n <= 14 ? 3 : 4);
const pelajaran = readdirSync('src/modules').filter((m) => existsSync(`src/modules/${m}/pelajaran.mdx`));

test.each(pelajaran)('%s ada di tahap yang benar', (m) => {
  const isi = readFileSync(`src/modules/${m}/pelajaran.mdx`, 'utf8');
  expect(Number(/^tahap: (\d)/m.exec(isi)?.[1])).toBe(tahapUntuk(Number(m.slice(0, 2))));
});
