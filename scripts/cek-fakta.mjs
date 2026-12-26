// Memastikan setiap fakta di brief.md punya sumber dan tanggal cek, dan sumbernya tidak hilang.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const salah = [];
const sumber = new Map();

for (const m of readdirSync('src/modules')) {
  const file = `src/modules/${m}/brief.md`;
  if (!existsSync(file)) { salah.push(`${m}: brief.md tidak ada`); continue; }
  const bagian = readFileSync(file, 'utf8').split(/^## /m).find((b) => /^Fakta\s/.test(b)) ?? '';
  // Bagian Fakta boleh berisi beberapa tabel; baris judul dan pemisah dilewati.
  const baris = bagian.split('\n').filter((l) => l.startsWith('|') && !/^\|[\s:|-]+\|\s*$/.test(l) && !/^\|\s*Fakta\s*\|/.test(l));
  if (baris.length === 0) salah.push(`${m}: tabel Fakta kosong`);
  for (const b of baris) {
    const kolom = b.split('|').slice(1, -1).map((k) => k.trim());
    const [asal, tanggal] = kolom.slice(-2);
    const url = [
      ...asal.matchAll(/https?:\/\/[^\s|)`;,]+/g),
      ...asal.matchAll(/(?<![\w/])HL\/[^\s|)`;,]+/g), // HL/ = docs resmi Hyperliquid
    ].map(([u]) => u.replace(/^HL\//, 'https://hyperliquid.gitbook.io/hyperliquid-docs/'));
    // Selain URL, sumber boleh berupa API resmi atau turunan dari baris lain yang bersumber.
    const adaSumber = url.length > 0 || /^(API|Turunan|Header jawaban API|Diuji)/.test(asal);
    if (!adaSumber || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) salah.push(`${m}: sumber atau tanggal kurang: ${b}`);
    for (const u of url) sumber.set(u, m);
  }
}

// Dibuka 12 sekaligus. Kalau semuanya sekaligus, banyak yang gagal tersambung dan tautan mati bisa terlewat.
const antrean = [...sumber];
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let s; (s = antrean.pop()); ) {
    const [url, m] = s;
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (r.status === 404 || r.status === 410) salah.push(`${m}: sumber hilang (${r.status}): ${url}`);
      await r.body?.cancel();
    } catch (e) {
      // Jaringan mati bukan kesalahan materi, jadi hanya peringatan.
      console.warn(`peringatan, tidak bisa dibuka: ${url} (${e.message})`);
    }
  }
}));

if (salah.length) { console.error(salah.join('\n')); process.exit(1); }
console.log(`${sumber.size} sumber fakta diperiksa`);
