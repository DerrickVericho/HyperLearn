// Memastikan setiap fakta di brief.md punya sumber dan tanggal cek, dan sumbernya tidak hilang.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const salah = [];
const sumber = new Map();

for (const m of readdirSync('src/modules')) {
  const file = `src/modules/${m}/brief.md`;
  if (!existsSync(file)) { salah.push(`${m}: brief.md tidak ada`); continue; }
  const bagian = readFileSync(file, 'utf8').split(/^## /m).find((b) => /^Fakta\s/.test(b)) ?? '';
  const baris = bagian.split('\n').filter((l) => l.startsWith('|')).slice(2);
  if (baris.length === 0) salah.push(`${m}: tabel Fakta kosong`);
  for (const b of baris) {
    const url = b.match(/https?:\/\/[^\s|)]+/)?.[0];
    if (!url || !/\|\s*\d{4}-\d{2}-\d{2}\s*\|\s*$/.test(b)) salah.push(`${m}: sumber atau tanggal kurang: ${b}`);
    else sumber.set(url, m);
  }
}

await Promise.all([...sumber].map(async ([url, m]) => {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (r.status === 404 || r.status === 410) salah.push(`${m}: sumber hilang (${r.status}): ${url}`);
  } catch (e) {
    // Jaringan mati bukan kesalahan materi, jadi hanya peringatan.
    console.warn(`peringatan, tidak bisa dibuka: ${url} (${e.message})`);
  }
}));

if (salah.length) { console.error(salah.join('\n')); process.exit(1); }
console.log(`${sumber.size} sumber fakta diperiksa`);
