import type { HasilLab } from './lab';

const BATAS_MS = 10_000;
let worker: Worker | undefined;
let siap: Promise<void> | undefined;

function buat() {
  const w = new Worker(new URL('./lab-ts-worker.ts', import.meta.url), { type: 'module' });
  worker = w;
  siap = new Promise((selesai, gagal) => {
    w.onmessage = () => selesai();
    w.onerror = () => { buang(); gagal(new Error('TypeScript gagal dimuat. Coba jalankan lagi.')); };
  });
}
function buang() {
  worker?.terminate();
  worker = siap = undefined;
}

/** Jalan di worker, supaya loop tanpa akhir bisa dihentikan tanpa membekukan halaman. */
export async function jalankanLabTsBrowser(kode: string, tes: string): Promise<HasilLab> {
  if (!worker) buat();
  await siap;
  const w = worker!;
  return new Promise((selesai, gagal) => {
    let nama = 'pemeriksaan tipe';
    const jam = setTimeout(() => {
      buang();
      gagal(new Error(`Dihentikan sesudah ${BATAS_MS / 1000} detik di ${nama}. Mungkin ada loop tanpa akhir, atau Promise yang tidak pernah selesai.`));
    }, BATAS_MS);
    w.onmessage = ({ data }) => {
      if (data.mulai) { nama = data.mulai; return; }
      clearTimeout(jam);
      if (data.hasil) selesai(data.hasil);
      else gagal(new Error(data.gagal));
    };
    w.postMessage({ kode, tes });
  });
}
