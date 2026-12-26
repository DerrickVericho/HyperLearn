import { jalankanLabTs } from './lab-ts';

postMessage({ siap: true });
onmessage = async ({ data }) => {
  try {
    postMessage({ hasil: await jalankanLabTs(data.kode, data.tes, (nama) => postMessage({ mulai: nama })) });
  } catch (e) {
    postMessage({ gagal: e instanceof Error ? e.message : String(e) });
  }
};
