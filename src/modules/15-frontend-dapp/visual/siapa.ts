// Semua waktu karangan, dalam detik sejak klik (brief modul 15, bagian "Visual").
export const BATAS_MENYERAH = 30; // dihitung dari hash

export const SKENARIO = {
  berhasil: { nama: 'Berhasil', hash: 4.2, blok: 5, receipt: 5.5, core: undefined, benar: 'Berhasil', sumbu: 30 },
  revert: { nama: 'Revert', hash: 4.2, blok: 5, receipt: 5.5, core: undefined, benar: 'Gagal', sumbu: 30 },
  batal: { nama: 'Dibatalkan, nonce sama', hash: 4.2, blok: 21, receipt: 21.5, core: undefined, benar: 'Gagal', sumbu: 30 },
  besar: { nama: 'Blok besar', hash: 4.2, blok: 52, receipt: 52.5, core: undefined, benar: 'Berhasil', sumbu: 60 },
  core: { nama: 'Aksi HyperCore gagal', hash: 4.2, blok: 5, receipt: 5.5, core: 8, benar: 'Gagal', sumbu: 30 },
} as const;

export const LAYAR = {
  A: 'hash berarti berhasil',
  B: 'receipt berarti berhasil, tanpa membaca status',
  C: 'receipt dibaca statusnya dan transaksi penggantinya',
  D: 'seperti C, dan menunggu hasil HyperCore',
} as const;

export type Skenario = keyof typeof SKENARIO;
export type Layar = keyof typeof LAYAR;
export type Kata = 'Terkirim' | 'Menunggu HyperCore' | 'Berhasil' | 'Gagal';

const bulat = (n: number) => Math.round(n * 10) / 10;

export function hitung(skenario: Skenario, layar: Layar, menyerah: boolean) {
  const s = SKENARIO[skenario];
  const batas = bulat(s.hash + BATAS_MENYERAH);
  // Layar A tidak menunggu apa pun, jadi tidak bisa menyerah.
  const menyerahKena = menyerah && layar !== 'A' && s.receipt > batas;
  const tunggu = { detik: s.hash as number, kata: 'Terkirim' as Kata };
  const kabar: { detik: number; kata: Kata }[] =
    layar === 'A' ? [{ detik: s.hash, kata: 'Berhasil' }]
    : menyerahKena ? [tunggu, { detik: batas, kata: 'Gagal' }]
    : layar === 'B' ? [tunggu, { detik: s.receipt, kata: 'Berhasil' }]
    // Revert dan pembatalan terbaca dari receipt. Penolakan HyperCore tidak.
    : s.core === undefined ? [tunggu, { detik: s.receipt, kata: s.benar }]
    : layar === 'C' ? [tunggu, { detik: s.receipt, kata: 'Berhasil' }]
    : [tunggu, { detik: s.receipt, kata: 'Menunggu HyperCore' }, { detik: s.core, kata: s.benar }];

  const { detik: muncul, kata } = kabar[kabar.length - 1];
  const tahu = s.core ?? s.blok; // detik kebenaran diketahui
  const salah = kata !== s.benar;
  const sesat = salah
    ? { dari: muncul, sampai: s.sumbu as number, lama: undefined }
    : muncul < tahu
      ? { dari: muncul, sampai: tahu, lama: bulat(tahu - muncul) }
      : undefined;
  return { ...s, kabar, kata, muncul, sesat, menyerahKena };
}

export function padaDetik(h: ReturnType<typeof hitung>, skenario: Skenario, t: number) {
  const masuk = {
    berhasil: 'Masuk blok, berhasil',
    revert: 'Masuk blok, revert',
    batal: 'Yang masuk blok adalah pembatalan, bukan setoran',
    besar: 'Masuk blok besar, berhasil',
    core: 'Masuk blok, berhasil di EVM',
  }[skenario];
  return {
    dompet: t < h.hash ? 'Menunggu tanda tangan, belum ada hash' : skenario === 'batal' ? 'Hash sudah ada, lalu pembatalan dikirim dengan nonce sama' : 'Hash sudah ada',
    blok: t < h.blok ? 'Belum masuk blok' : masuk,
    core: h.core === undefined ? 'Tidak terlibat' : t < h.core ? 'Belum ada kabar' : 'Aksi ditolak',
    layar: h.kabar.filter((k) => k.detik <= t).pop()?.kata,
    sesat: h.sesat !== undefined && t >= h.sesat.dari && (h.sesat.lama === undefined || t < h.sesat.sampai),
  };
}
