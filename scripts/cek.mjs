// npm run cek: menjalankan semua pemeriksaan sekaligus dan melaporkan mana yang gagal.
import { spawn } from 'node:child_process';

const bagian = {
  tipe: 'npx astro check',
  tes: 'npx vitest run',
  fakta: 'node scripts/cek-fakta.mjs',
  halaman: 'npm run build && npx playwright test',
};

const hasil = await Promise.all(
  Object.entries(bagian).map(
    ([nama, perintah]) =>
      new Promise((selesai) => {
        const mulai = Date.now();
        let keluaran = '';
        const p = spawn(perintah, { shell: true, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
        p.stdout.on('data', (d) => (keluaran += d));
        p.stderr.on('data', (d) => (keluaran += d));
        p.on('close', (kode) => selesai({ nama, kode, keluaran, detik: ((Date.now() - mulai) / 1000).toFixed(1) }));
      }),
  ),
);

for (const h of hasil.filter((h) => h.kode !== 0)) console.log(`\n===== ${h.nama} gagal =====\n${h.keluaran}`);
console.log('');
for (const h of hasil) console.log(`${h.kode === 0 ? 'LULUS' : 'GAGAL'}  ${h.nama} (${h.detik} detik)`);
process.exit(hasil.every((h) => h.kode === 0) ? 0 : 1);
