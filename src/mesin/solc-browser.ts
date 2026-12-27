import type { Solc } from './compiler';

let worker: Worker | undefined;
let nomor = 0;
const menunggu = new Map<number, { selesai: (o: string) => void; gagal: (e: Error) => void }>();

function ambilWorker(): Worker {
  if (worker) return worker;
  const w = new Worker(`${import.meta.env.BASE_URL}solc-worker.js`);
  w.onmessage = ({ data }) => {
    const p = menunggu.get(data.id);
    menunggu.delete(data.id);
    if (data.galat) p?.gagal(new Error(data.galat));
    else p?.selesai(data.output);
  };
  w.onerror = () => {
    for (const p of menunggu.values()) p.gagal(new Error('Compiler gagal dimuat. Coba jalankan lagi.'));
    menunggu.clear();
    w.terminate();
    worker = undefined; // percobaan berikutnya membuat worker baru
  };
  return (worker = w);
}

/** Compile di web worker supaya halaman tidak membeku. */
export const solcBrowser: Solc = (input) =>
  new Promise((selesai, gagal) => {
    const id = ++nomor;
    menunggu.set(id, { selesai, gagal });
    ambilWorker().postMessage({ id, input });
  });
