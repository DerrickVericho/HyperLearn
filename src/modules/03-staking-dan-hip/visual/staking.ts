/** Model visual "keluar dari staking". Waktu dalam jam, HYPE bilangan bulat. Fungsi murni, tanpa React. */
export const VALIDATOR = ['A', 'B'] as const;
export type Validator = (typeof VALIDATOR)[number];
export const HARI = 24;
const KUNCI = HARI;
const ANTREAN = 7 * HARI;
const MAKS_ANTREAN = 5;

export interface Delegasi { jumlah: number; terkunciSampai: number }
export interface Penarikan { jumlah: number; selesai: number }
export interface State {
  jam: number;
  spot: number;
  staking: number;
  delegasi: Record<Validator, Delegasi | null>;
  antrean: Penarikan[];
}
export type Aksi =
  | { jenis: 'setor' | 'tarik'; n: number }
  | { jenis: 'delegasikan' | 'cabut'; n: number; v: Validator }
  | { jenis: 'maju'; jam: number }
  | { jenis: 'lompat' };
/** `state` sama persis dengan masukannya kalau `ditolak` true atau tidak ada yang berubah. */
export interface Hasil { state: State; pesan: string; ditolak?: true }

/** Jam 0 menjadi "Hari 1, 00:00". */
export const tulisJam = (jam: number) => `Hari ${Math.floor(jam / HARI) + 1}, ${String(jam % HARI).padStart(2, '0')}:00`;
export function tulisLama(jam: number): string {
  const [h, j] = [Math.floor(jam / HARI), jam % HARI];
  return [h && `${h} hari`, j && `${j} jam`].filter(Boolean).join(' ') || 'langsung';
}

export const total = (s: State) =>
  s.spot + s.staking + VALIDATOR.reduce((t, v) => t + (s.delegasi[v]?.jumlah ?? 0), 0) + s.antrean.reduce((t, p) => t + p.jumlah, 0);

/** Akhir kunci atau selesainya penarikan yang paling dekat. */
export const kejadianBerikutnya = (s: State): number | undefined =>
  [...VALIDATOR.map((v) => s.delegasi[v]?.terkunciSampai ?? 0), ...s.antrean.map((p) => p.selesai)]
    .filter((j) => j > s.jam).sort((a, b) => a - b)[0];

function majuKe(s: State, jam: number): Hasil {
  const masuk = s.antrean.filter((p) => p.selesai <= jam).reduce((t, p) => t + p.jumlah, 0);
  const lepas = VALIDATOR.filter((v) => { const d = s.delegasi[v]; return d && d.terkunciSampai > s.jam && d.terkunciSampai <= jam; });
  return {
    state: { ...s, jam, spot: s.spot + masuk, antrean: s.antrean.filter((p) => p.selesai > jam) },
    pesan: [
      `Sekarang ${tulisJam(jam)}.`,
      masuk > 0 && `${masuk} HYPE sampai di spot.`,
      ...lepas.map((v) => `Kunci di ${v} berakhir.`),
      !masuk && !lepas.length && 'Tidak ada HYPE yang berpindah.',
    ].filter(Boolean).join(' '),
  };
}

export function jalankan(s: State, a: Aksi): Hasil {
  const tolak = (pesan: string): Hasil => ({ state: s, pesan, ditolak: true });
  if (a.jenis === 'maju') return majuKe(s, s.jam + a.jam);
  if (a.jenis === 'lompat') {
    const jam = kejadianBerikutnya(s);
    return jam === undefined
      ? { state: s, pesan: 'Jam tidak berubah. Tidak ada kunci yang berjalan, dan antrean tarik kosong.' }
      : majuKe(s, jam);
  }

  const { n } = a;
  if (!Number.isInteger(n) || n <= 0) return tolak('Jumlahnya harus bilangan bulat positif.');
  if (a.jenis === 'setor') {
    if (n > s.spot) return tolak(`Spot hanya berisi ${s.spot} HYPE.`);
    return { state: { ...s, spot: s.spot - n, staking: s.staking + n }, pesan: `${n} HYPE pindah dari spot ke akun staking.` };
  }
  if (a.jenis === 'cabut') {
    const d = s.delegasi[a.v];
    if (!d) return tolak(`Tidak ada delegasi di ${a.v}.`);
    if (s.jam < d.terkunciSampai) return tolak(`Semua ${d.jumlah} HYPE di ${a.v} masih terkunci sampai ${tulisJam(d.terkunciSampai)}.`);
    if (n > d.jumlah) return tolak(`Delegasi di ${a.v} hanya ${d.jumlah} HYPE.`);
    return {
      state: { ...s, staking: s.staking + n, delegasi: { ...s.delegasi, [a.v]: n === d.jumlah ? null : { ...d, jumlah: d.jumlah - n } } },
      pesan: `${n} HYPE dari ${a.v} sudah di akun staking. Tidak ada waktu tunggu yang berjalan di sana.`,
    };
  }
  // Delegasikan dan tarik sama-sama mengambil dari akun staking.
  if (n > s.staking) return tolak(`Akun staking hanya berisi ${s.staking} HYPE.`);
  if (a.jenis === 'delegasikan') {
    const lama = s.delegasi[a.v]?.jumlah ?? 0;
    const terkunciSampai = s.jam + KUNCI; // satu waktu untuk seluruh delegasi di validator ini, bukan per setoran
    return {
      state: { ...s, staking: s.staking - n, delegasi: { ...s.delegasi, [a.v]: { jumlah: lama + n, terkunciSampai } } },
      pesan: lama
        ? `Semua ${lama + n} HYPE di ${a.v} terkunci sampai ${tulisJam(terkunciSampai)}, bukan hanya ${n} yang baru. Terlihat dari API, tidak tertulis di docs.`
        : `${n} HYPE didelegasikan ke ${a.v}, dan terkunci sampai ${tulisJam(terkunciSampai)}.`,
    };
  }
  if (s.antrean.length >= MAKS_ANTREAN) {
    return tolak(`Antrean tarik sudah berisi ${MAKS_ANTREAN} penarikan. Ada tempat lagi pada ${tulisJam(Math.min(...s.antrean.map((p) => p.selesai)))}.`);
  }
  const selesai = s.jam + ANTREAN;
  return {
    state: { ...s, staking: s.staking - n, antrean: [...s.antrean, { jumlah: n, selesai }] },
    pesan: `${n} HYPE masuk antrean tarik. Selesai ${tulisJam(selesai)}.`,
  };
}

/* Misi */

export type IdMisi = 1 | 2 | 3 | 4;
export interface Misi {
  nama: string;
  cerita: string;
  target: string;
  tanya: string;
  pilihan: string[];
  /** Isian awal kolom jumlah. */
  isian: number;
  awal: State;
  tercapai: (s: State) => boolean;
}
const awal = (isi: Partial<State>): State => ({ jam: 0, spot: 0, staking: 0, antrean: [], ...isi, delegasi: { A: null, B: null, ...isi.delegasi } });
const LAMA = { jumlah: 100, terkunciSampai: 0 };

export const MISI: Record<IdMisi, Misi> = {
  1: {
    nama: 'Butuh HYPE untuk dijual', target: '100 HYPE di spot', isian: 100,
    cerita: 'Ani punya 100 HYPE di validator A. Kuncinya sudah berakhir.',
    tanya: 'Berapa hari paling cepat sampai 100 HYPE itu bisa dijual?', pilihan: ['1 hari', '7 hari', '8 hari'],
    awal: awal({ delegasi: { A: LAMA, B: null } }), tercapai: (s) => s.spot >= 100,
  },
  2: {
    nama: 'Baru menambah', target: 'minimal 100 HYPE di spot', isian: 10,
    cerita: 'Ani punya 100 HYPE di validator A, dan kuncinya sudah berakhir. Ada 10 HYPE lagi di akun staking.',
    tanya: 'Setelah itu, kapan paling cepat 100 HYPE yang lama sampai di spot?', pilihan: ['7 hari', '8 hari', '14 hari'],
    awal: awal({ staking: 10, delegasi: { A: LAMA, B: null } }), tercapai: (s) => s.spot >= 100,
  },
  3: {
    nama: 'Ganti validator', target: '100 HYPE di validator B', isian: 100,
    cerita: 'Ani punya 100 HYPE di validator A. Kuncinya sudah berakhir. Ia ingin pindah ke validator B.',
    tanya: 'Berapa lama pindahnya?', pilihan: ['langsung', '1 hari', '7 hari'],
    awal: awal({ delegasi: { A: LAMA, B: null } }), tercapai: (s) => (s.delegasi.B?.jumlah ?? 0) >= 100,
  },
  4: {
    nama: 'Menyusul empat penarikan', target: '100 HYPE di spot, secepat mungkin', isian: 10,
    cerita: 'Empat penarikan 10 HYPE sudah berjalan. Ada 60 HYPE lagi di akun staking.',
    tanya: 'Kamu menarik 10 dulu, lalu 50. Apa yang terjadi pada yang kedua?', pilihan: ['masuk antrean tarik', 'digabung', 'ditolak'],
    awal: awal({ staking: 60, antrean: [20, 44, 92, 140].map((selesai) => ({ jumlah: 10, selesai })) }), tercapai: (s) => s.spot >= 100,
  },
};

/** Misi 2 selalu dimulai dengan mendelegasikan 10. Ke B baru boleh setelah jalur A pernah selesai. */
export function cobaMisi(id: IdMisi, riwayat: State[], a: Aksi, bolehB: boolean): Hasil {
  const s = riwayat.at(-1)!;
  if (id === 2 && s === MISI[2].awal && !(a.jenis === 'delegasikan' && a.n === 10 && (a.v === 'A' || bolehB))) {
    return { state: s, ditolak: true, pesan: `Misi ini dimulai dengan mendelegasikan 10 HYPE ke ${bolehB ? 'A atau B' : 'A'}.` };
  }
  return jalankan(s, a);
}

/** Jam tercepat untuk mencapai target. Di misi 2, tergantung validator yang menerima 10 HYPE tambahan. */
export const tercepat = (id: IdMisi, riwayat: State[]) => (id === 3 ? 0 : id === 2 && !riwayat[1]?.delegasi.B ? KUNCI + ANTREAN : ANTREAN);

/* Garis waktu */

export interface Rentang { dari: number; sampai: number; jumlah: number }
/** Semua yang pernah berjalan, supaya waktu yang sudah lewat tetap terlihat. */
export function garisWaktu(riwayat: State[]): { kunci: Record<Validator, Rentang[]>; diam: Rentang[]; tarik: Rentang[] } {
  const kunci: Record<Validator, Rentang[]> = { A: [], B: [] };
  const diam: Rentang[] = [];
  const tarik = new Set<Penarikan>(); // objek penarikan tidak pernah disalin, jadi tiap penarikan muncul sekali
  riwayat.forEach((s, i) => {
    s.antrean.forEach((p) => tarik.add(p));
    for (const v of VALIDATOR) {
      const d = s.delegasi[v];
      const akhir = kunci[v].at(-1);
      if (!d || d.terkunciSampai <= s.jam) continue;
      if (akhir && akhir.sampai >= d.terkunciSampai - KUNCI) Object.assign(akhir, { sampai: d.terkunciSampai, jumlah: d.jumlah });
      else kunci[v].push({ dari: d.terkunciSampai - KUNCI, sampai: d.terkunciSampai, jumlah: d.jumlah });
    }
    const nanti = riwayat[i + 1];
    if (!nanti || nanti.jam === s.jam || !s.staking) return;
    const akhir = diam.at(-1);
    if (akhir?.sampai === s.jam && akhir.jumlah === s.staking) akhir.sampai = nanti.jam;
    else diam.push({ dari: s.jam, sampai: nanti.jam, jumlah: s.staking });
  });
  return { kunci, diam, tarik: [...tarik].map((p) => ({ dari: Math.max(0, p.selesai - ANTREAN), sampai: p.selesai, jumlah: p.jumlah })) };
}
