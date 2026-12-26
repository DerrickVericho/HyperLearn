// Pengecilan deret panggilan, mengikuti shrink_sequence_by_removing di Foundry v1.11.0
// (crates/evm/evm/src/executors/invariant/shrink.rs, dicek 2026-12-26). Argumen tidak ikut dikecilkan.
export const PENABUNG = ['Ani', 'Budi', 'Citra'] as const;
type Penabung = (typeof PENABUNG)[number];

export type Panggilan =
  | { fungsi: 'deposit' | 'withdraw'; siapa: Penabung; jumlah: number }
  | { fungsi: 'withdrawAll'; siapa: Penabung }
  | { fungsi: 'passTime'; hari: number };

export const DERET: Panggilan[] = [
  { fungsi: 'deposit', siapa: 'Budi', jumlah: 4 },
  { fungsi: 'passTime', hari: 3 },
  { fungsi: 'deposit', siapa: 'Ani', jumlah: 5 },
  { fungsi: 'withdraw', siapa: 'Budi', jumlah: 1 },
  { fungsi: 'deposit', siapa: 'Citra', jumlah: 2 },
  { fungsi: 'withdraw', siapa: 'Ani', jumlah: 2 },
  { fungsi: 'passTime', hari: 1 },
  { fungsi: 'withdrawAll', siapa: 'Ani' },
  { fungsi: 'deposit', siapa: 'Budi', jumlah: 3 },
  { fungsi: 'withdrawAll', siapa: 'Citra' },
  { fungsi: 'passTime', hari: 2 },
  { fungsi: 'deposit', siapa: 'Ani', jumlah: 6 },
];
export const SEMUA = DERET.map((_, i) => i + 1);

export interface Baris { nomor: number; saldo: number[]; kontrak: number; handler: number; dilewati: boolean }

/** Menjalankan panggilan bernomor ini dari keadaan kosong, sampai invariant gagal.
    Kontraknya versi rusak: celengan yang habis dihapus, termasuk tanda bahwa pemiliknya sudah terdaftar. */
export function jalankan(nomor: number[]): { gagal: boolean; baris: Baris[] } {
  const saldo = { Ani: 0, Budi: 0, Citra: 0 };
  const terdaftar = new Set<Penabung>();
  const catatanHandler = new Set<Penabung>();
  const baris: Baris[] = [];
  let kontrak = 0;
  for (const n of nomor) {
    const p = DERET[n - 1];
    let dilewati = false;
    if (p.fungsi === 'deposit') {
      if (!terdaftar.has(p.siapa)) { terdaftar.add(p.siapa); kontrak++; }
      saldo[p.siapa] += p.jumlah;
      catatanHandler.add(p.siapa);
    } else if (p.fungsi !== 'passTime') {
      dilewati = saldo[p.siapa] === 0; // handler tidak menarik dari celengan kosong
      saldo[p.siapa] -= p.fungsi === 'withdrawAll' ? saldo[p.siapa] : Math.min(p.jumlah, saldo[p.siapa]);
      if (saldo[p.siapa] === 0) terdaftar.delete(p.siapa);
    }
    baris.push({ nomor: n, saldo: PENABUNG.map((s) => saldo[s]), kontrak, handler: catatanHandler.size, dilewati });
    if (kontrak !== catatanHandler.size) return { gagal: true, baris };
  }
  return { gagal: false, baris };
}

export interface Percobaan { buang: number[]; sisa: number[]; gagal: boolean }

/** Buang blok (separuh, lalu setengahnya, sampai dua), lalu satu per satu sampai tidak ada yang bisa dibuang. */
export function kecilkanDeret(): Percobaan[] {
  const jejak: Percobaan[] = [];
  let ada = SEMUA;
  function coba(buang: number[]) {
    const sisa = ada.filter((n) => !buang.includes(n));
    const { gagal } = jalankan(sisa);
    jejak.push({ buang, sisa, gagal });
    if (gagal) ada = sisa;
    return gagal;
  }

  for (let besar = SEMUA.length >> 1; besar >= 2; besar >>= 1) {
    const mulai = ada;
    let berkurang = false;
    for (let i = 0; i < mulai.length; i += besar) berkurang = coba(mulai.slice(i, i + besar)) || berkurang;
    if (!berkurang && mulai.length / besar >= 8) break;
  }
  let tetap = 0;
  for (let i = 0; ada.length > 1 && tetap < ada.length; i = (i + 1) % SEMUA.length) {
    if (!ada.includes(i + 1)) continue;
    tetap = coba([i + 1]) ? 0 : tetap + 1;
  }
  return jejak;
}

/** Panggilan yang masih ada sesudah satu percobaan. */
export const tersisa = (p: Percobaan) => (p.gagal ? p.sisa : [...p.sisa, ...p.buang].sort((a, b) => a - b));

/** [1, 2, 3, 7, 8] menjadi "1-3, 7, 8". Tanda hubung hanya untuk tiga angka atau lebih. */
export function rentang(nomor: number[]): string {
  const kelompok: number[][] = [];
  for (const n of nomor) {
    const akhir = kelompok.at(-1);
    if (akhir?.at(-1) === n - 1) akhir.push(n);
    else kelompok.push([n]);
  }
  return kelompok.map((k) => (k.length > 2 ? `${k[0]}-${k.at(-1)}` : k.join(', '))).join(', ');
}
