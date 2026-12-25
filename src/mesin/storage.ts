// Menerjemahkan slot storage mentah menjadi nama dan nilai variabel memakai storageLayout dari solc.
import { concat, hexToBigInt, hexToString, keccak256, numberToHex, pad, slice, type Address, type Hex } from 'viem';

export interface TataLetak {
  storage: { label: string; slot: string; offset: number; type: string }[];
  types: Record<string, Tipe> | null;
}
interface Tipe {
  encoding: 'inplace' | 'mapping' | 'dynamic_array' | 'bytes';
  label: string;
  numberOfBytes: string;
  key?: string;
  value?: string;
  base?: string;
  members?: { label: string; slot: string; offset: number; type: string }[];
}

export interface BarisStorage {
  nama: string;
  tipe: string;
  slot: Hex;
  nilai: string;
  kosong: boolean;
}

const MAKS_ELEMEN = 10;
const keSlot = (n: bigint) => numberToHex(n, { size: 32 });

/** `akun` dipakai sebagai daftar kunci untuk mapping(address => ...), karena mapping tidak menyimpan kuncinya. */
export async function bacaStorage(
  layout: TataLetak,
  ambil: (slot: Hex) => Promise<Hex>,
  akun: Record<string, Address>,
): Promise<BarisStorage[]> {
  const baris: BarisStorage[] = [];
  const tambah = (nama: string, tipe: string, slot: bigint, nilai: string, kosong: boolean) =>
    baris.push({ nama, tipe, slot: keSlot(slot), nilai, kosong });

  async function baca(nama: string, idTipe: string, slot: bigint, offset: number): Promise<void> {
    const t = layout.types![idTipe];
    const ukuran = Number(t.numberOfBytes);

    if (t.encoding === 'mapping') {
      const kunciTipe = layout.types![t.key!].label;
      const kunci: [string, Hex][] =
        kunciTipe === 'address'
          ? Object.entries(akun).map(([n, a]) => [n, pad(a, { size: 32 })])
          : /^uint/.test(kunciTipe)
            ? Array.from({ length: MAKS_ELEMEN }, (_, i) => [String(i), keSlot(BigInt(i))])
            : [];
      for (const [n, k] of kunci) {
        const sebelum = baris.length;
        await baca(`${nama}[${n}]`, t.value!, hexToBigInt(keccak256(concat([k, keSlot(slot)]))), 0);
        // Kunci angka tidak terbatas, jadi hanya yang terisi yang ditampilkan.
        if (kunciTipe !== 'address' && baris.slice(sebelum).every((b) => b.kosong)) baris.length = sebelum;
      }
      return;
    }
    if (t.encoding === 'bytes') {
      const isi = await ambil(keSlot(slot));
      const akhir = hexToBigInt(slice(isi, 31));
      let data: Hex;
      if (akhir % 2n === 0n) data = akhir === 0n ? '0x' : slice(isi, 0, Number(akhir / 2n));
      else {
        const panjang = Number((hexToBigInt(isi) - 1n) / 2n);
        const mulai = hexToBigInt(keccak256(keSlot(slot)));
        const kata = await Promise.all(Array.from({ length: Math.ceil(panjang / 32) }, (_, i) => ambil(keSlot(mulai + BigInt(i)))));
        data = slice(concat(kata), 0, panjang);
      }
      tambah(nama, t.label, slot, t.label === 'string' ? JSON.stringify(hexToString(data)) : data, data === '0x');
      return;
    }
    if (t.encoding === 'dynamic_array' || t.base) {
      const dinamis = t.encoding === 'dynamic_array';
      const dasar = Number(layout.types![t.base!].numberOfBytes);
      const jumlah = dinamis ? Number(hexToBigInt(await ambil(keSlot(slot)))) : Number(t.label.match(/\[(\d+)\]$/)![1]);
      if (dinamis) tambah(`${nama}.length`, 'uint256', slot, String(jumlah), jumlah === 0);
      const mulai = dinamis ? hexToBigInt(keccak256(keSlot(slot))) : slot;
      const perSlot = Math.max(1, Math.floor(32 / dasar)); // elemen kecil berbagi satu slot
      const slotPerElemen = BigInt(Math.max(1, Math.ceil(dasar / 32)));
      for (let i = 0; i < Math.min(jumlah, MAKS_ELEMEN); i++) {
        await baca(`${nama}[${i}]`, t.base!, mulai + BigInt(Math.floor(i / perSlot)) * slotPerElemen, (i % perSlot) * dasar);
      }
      return;
    }
    if (t.members) {
      for (const m of t.members) await baca(`${nama}.${m.label}`, m.type, slot + BigInt(m.slot), m.offset);
      return;
    }
    // Nilai sederhana disimpan dari byte paling kanan.
    const isi = slice(await ambil(keSlot(slot)), 32 - offset - ukuran, 32 - offset);
    const angka = hexToBigInt(isi);
    tambah(nama, t.label, slot, terjemahkan(t.label, isi, angka, ukuran, akun), angka === 0n);
  }

  for (const v of layout.storage) await baca(v.label, v.type, BigInt(v.slot), v.offset);
  return baris;
}

function terjemahkan(label: string, isi: Hex, angka: bigint, ukuran: number, akun: Record<string, Address>): string {
  if (label === 'bool') return angka ? 'true' : 'false';
  if (/^uint/.test(label)) return String(angka);
  if (/^int/.test(label)) return String(BigInt.asIntN(ukuran * 8, angka));
  if (/^enum/.test(label)) return String(angka);
  if (/^(address|contract)/.test(label)) return namaAkun(isi, akun);
  return isi;
}

export function namaAkun(alamat: string, akun: Record<string, Address>): string {
  return Object.entries(akun).find(([, a]) => a.toLowerCase() === alamat.toLowerCase())?.[0] ?? alamat;
}
