// Menjalankan lab: compile kode pelajar bersama tes.sol, lalu jalankan setiap fungsi test...().
// Format tesnya sama dengan Foundry (setUp + test...), jadi file yang sama bisa dipakai di sana.
import type { Abi } from 'viem';
import { compile, type Galat, type Solc } from './compiler';
import { Simulator, type HyperCoreTiruan } from './evm';

export interface HasilTes {
  nama: string;
  lulus: boolean;
  sebab?: string;
  /** Hanya untuk lab Solidity. */
  gas?: bigint;
}

export interface HasilLab {
  /** Kode bisa di-compile. */
  terkompilasi: boolean;
  galat: Galat[];
  tes: HasilTes[];
  lulus: boolean;
}

/** Harga contoh dalam format mentah precompile: BTC (0) = 50.000,0 dan ETH (1) = 2.500,00. */
export const CORE_BAWAAN: HyperCoreTiruan = {
  oraclePx: { 0: 500_000n, 1: 250_000n },
  blokL1: 1_000_000n,
};

/** `kode` tersedia untuk tes sebagai "./Lab.sol". */
export async function jalankanLab(
  solc: Solc,
  kode: string,
  tes: string,
  core: HyperCoreTiruan = CORE_BAWAAN,
): Promise<HasilLab> {
  const hasil = await compile(solc, { 'Lab.sol': kode, 'Tes.sol': tes });
  if (!hasil.berhasil) return { terkompilasi: false, galat: hasil.galat, tes: [], lulus: false };

  // Error buatan kontrak pelajar digabung supaya namanya terbaca saat tes gagal.
  const semuaError = Object.values(hasil.kontrak).flatMap((k) => k.abi.filter((i) => i.type === 'error'));
  const daftar: HasilTes[] = [];

  for (const [kunci, kontrak] of Object.entries(hasil.kontrak)) {
    if (!kunci.startsWith('Tes.sol:')) continue;
    const fungsi = kontrak.abi.flatMap((i) => (i.type === 'function' ? [i.name] : []));
    const abi = [...kontrak.abi.filter((i) => i.type !== 'error'), ...semuaError] as Abi;

    // ABI diurutkan menurut abjad. Urutan di tes.sol lebih berguna karena mengikuti alur tugas.
    const urutan = (n: string) => tes.search(new RegExp(`function\\s+${n}\\b`));
    const namaTes = fungsi.filter((n) => n.startsWith('test')).sort((a, b) => urutan(a) - urutan(b));

    for (const nama of namaTes) {
      // Chain baru untuk setiap tes, sehingga tes tidak saling memengaruhi.
      const sim = await Simulator.buat(core, true); // kontrak tes membawa salinan kode pelajar, jadi bisa melewati 24 KB
      try {
        const alamat = await sim.deploy(kontrak);
        await sim.isiSaldo(alamat, 1_000n * 10n ** 18n);
        if (fungsi.includes('setUp')) {
          const s = await sim.panggil(alamat, abi, 'setUp');
          if (!s.berhasil) throw new Error(`setUp gagal: ${s.sebab}`);
        }
        const r = await sim.panggil(alamat, abi, nama);
        daftar.push({ nama, lulus: r.berhasil, sebab: r.sebab, gas: r.gas });
      } catch (e) {
        daftar.push({ nama, lulus: false, sebab: e instanceof Error ? e.message : String(e), gas: 0n });
      }
    }
  }
  if (daftar.length === 0) throw new Error('Tes.sol tidak punya fungsi test...()');
  // Peringatan tentang tes.sol (misalnya ukurannya) bukan urusan pelajar.
  const galat = hasil.galat.filter((g) => !g.pesan.includes('--> Tes.sol:'));
  return { terkompilasi: true, galat, tes: daftar, lulus: daftar.every((t) => t.lulus) };
}
