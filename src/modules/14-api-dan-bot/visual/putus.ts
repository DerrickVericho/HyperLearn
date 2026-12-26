// Satu fill per detik. Nomor fill = detiknya, dihitung dari fill terakhir yang diterima sebelum putus (0).
export const TERSIMPAN = 60;
export const SNAPSHOT = 30;
export const BATAS_HALAMAN = 2000;
export const LAMA = [10, 30, 90, 600, 2500] as const;

export interface Sakelar {
  isi: boolean;
  saring: boolean;
  halaman: boolean;
}

const rentang = (dari: number, sampai: number) => Array.from({ length: sampai - dari + 1 }, (_, i) => dari + i);

export function hitung(d: number, { isi, saring, halaman }: Sakelar) {
  const server = rentang(1 - TERSIMPAN, d);
  const sebelumPutus = rentang(1 - TERSIMPAN, 0);
  const snapshot = server.slice(-SNAPSHOT);
  // userFillsByTime: mulai inklusif dari waktu fill terakhir, paling banyak 2.000 baris per jawaban.
  const halamanRest: number[][] = [];
  for (let mulai = 0; isi; ) {
    const jawaban = rentang(mulai, Math.min(d, mulai + BATAS_HALAMAN - 1));
    halamanRest.push(jawaban);
    if (!halaman || jawaban.length < BATAS_HALAMAN) break;
    mulai = jawaban[jawaban.length - 1];
  }
  const rest = halamanRest.flat();

  const buku = [...sebelumPutus];
  const punya = new Set(buku);
  for (const fill of [...snapshot, ...rest]) {
    if (saring && punya.has(fill)) continue;
    buku.push(fill);
    punya.add(fill);
  }

  // Kolom garis waktu: rentang detik yang nasibnya sama.
  const websocket = new Set([...sebelumPutus, ...snapshot]);
  const dariRest = new Set(rest);
  const tepi = [1 - TERSIMPAN, d - SNAPSHOT + 1, 0, 1, BATAS_HALAMAN, d + 1];
  const urut = [...new Set(tepi)].filter((t) => t >= 1 - TERSIMPAN && t <= d + 1).sort((a, b) => a - b);
  const blok = urut.slice(1).map((batas, i) => {
    const isiBlok = rentang(urut[i], batas - 1);
    return {
      dari: urut[i],
      sampai: batas - 1,
      jumlah: isiBlok.length,
      putus: urut[i] >= 1,
      websocket: isiBlok.filter((f) => websocket.has(f)).length,
      rest: isiBlok.filter((f) => dariRest.has(f)).length,
      hilang: isiBlok.filter((f) => !punya.has(f)).length,
    };
  });

  return {
    terlewat: server.length - sebelumPutus.length,
    hilang: server.filter((f) => !punya.has(f)).length,
    ganda: buku.length - punya.size,
    halaman: halamanRest.map((h) => ({ dari: h[0], sampai: h[h.length - 1], baris: h.length })),
    baris: rest.length,
    blok,
  };
}
