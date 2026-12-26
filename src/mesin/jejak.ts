// Satu panggilan menjadi langkah per opcode, lalu kartu yang bisa dibaca. Dipakai komponen Penelusur.
import { bytesToHex, hexToBytes, numberToHex, slice, type Hex } from 'viem';
import type { Kontrak } from './compiler';
import type { LangkahMentah } from './evm';

export interface Langkah extends LangkahMentah {
  /** Nomor panggilan: berganti saat masuk kontrak lain. Kontrak yang sama bisa dipanggil dua kali. */
  bingkai: number;
  /** Potongan kode sumber (indeks karakter). Kosong kalau kodenya buatan compiler. */
  sumber?: [number, number];
  /** Kode bantu buatan compiler, bukan dari file kita. */
  bantu: boolean;
  /** Nama fungsi bantu yang dimulai di langkah ini. */
  masuk?: string;
  /** Lompatan yang meninggalkan sebuah fungsi. */
  keluar: boolean;
}
/** Beberapa langkah yang dibaca sebagai satu kejadian. `sampai` ikut termasuk. */
export interface Kartu { judul: string; arti: string; dari: number; sampai: number; gas: number }

interface Letak { mulai: number; panjang: number; berkas: number; lompat: string }

/** sourceMap solc: satu entri per instruksi, dan bagian yang kosong sama dengan entri sebelumnya. */
function petaPc(kode: Hex, peta: string): Map<number, Letak> {
  const b = hexToBytes(kode);
  const hasil = new Map<number, Letak>();
  let p = ['0', '0', '-1', '-'];
  let pc = 0;
  for (const entri of peta.split(';')) {
    const baru = entri.split(':');
    p = p.map((x, i) => baru[i] || x);
    hasil.set(pc, { mulai: +p[0], panjang: +p[1], berkas: +p[2], lompat: p[3] });
    pc += b[pc] >= 0x60 && b[pc] <= 0x7f ? b[pc] - 0x5e : 1; // PUSH1..PUSH32 diikuti nilainya
  }
  return hasil;
}

/** `kontrak`: alamat (huruf kecil) ke kontrak hasil compile dengan pilihan `jejak`. */
export function susunLangkah(mentah: LangkahMentah[], kontrak: Record<string, Kontrak>, kode: string): Langkah[] {
  const byte = new TextEncoder().encode(kode);
  // solc menghitung letak dalam byte, sedangkan string JavaScript dalam karakter.
  const huruf = (n: number) => new TextDecoder().decode(byte.subarray(0, n)).length;
  const peta = new Map<string, Map<number, Letak>>();
  const tumpukan: number[] = [];
  const awal = new Map<number, Letak | undefined>(); // potongan pertama sebuah bingkai: seluruh kontrak
  let bingkai = 0;
  return mentah.map((x) => {
    while (tumpukan.length > x.dalam + 1) tumpukan.pop();
    if (tumpukan.length <= x.dalam) tumpukan.push(bingkai++);
    const no = tumpukan.at(-1)!;
    const j = kontrak[x.alamatKode]?.jejak;
    if (j && !peta.has(x.alamatKode)) peta.set(x.alamatKode, petaPc(j.kode, j.peta));
    const l = peta.get(x.alamatKode)?.get(x.pc);
    if (!awal.has(no)) awal.set(no, l);
    const a = awal.get(no);
    const umum = !l || (l.mulai === a?.mulai && l.panjang === a.panjang && l.berkas === a.berkas);
    return {
      ...x,
      bingkai: no,
      sumber: !umum && l.berkas === j?.berkas ? [huruf(l.mulai), huruf(l.mulai + l.panjang)] : undefined,
      bantu: !!l && !!j?.bantu.includes(l.berkas),
      masuk: x.op === 'JUMPDEST' ? j?.masuk[x.pc] : undefined,
      keluar: x.op === 'JUMP' && l?.lompat === 'o',
    };
  });
}

const PENTING = /^(CALLDATALOAD|CALLDATACOPY|SHR|LT|GT|EQ|ADD|SUB|MUL|DIV|MOD|AND|OR|MLOAD|MSTORE|KECCAK256|CALLER|TIMESTAMP|SLOAD|SSTORE|LOG\d|JUMPI|CALL|STATICCALL|DELEGATECALL|RETURNDATACOPY|RETURN|REVERT|STOP)$/;
const BANTU: [RegExp, string][] = [
  [/^abi_decode/, 'Baca argumen'],
  [/^abi_encode/, 'Susun jawaban'],
  [/^(checked_add|increment)/, 'Tambah, lalu periksa luapan'],
  [/^(checked_sub|decrement)/, 'Kurangi, lalu periksa luapan'],
  [/^checked_/, 'Hitung, lalu periksa luapan'],
];
const PEMBANTU = 'Kode bantu compiler';

/** Melipat langkah menjadi kartu. Aturannya umum, tanpa pengecualian per contoh. */
export function lipat(L: Langkah[], nama: Record<string, string>, tanpaSumber = false, ringkas = false): Kartu[] {
  const kartu: Kartu[] = [];
  let dari = 0;
  const tutup = (judul: string, sampai: number) => {
    const gas = L.slice(dari, sampai + 1).reduce((s, x) => s + x.gas, 0);
    kartu.push({ judul, arti: artiKartu(judul, L, sampai, nama), dari, sampai, gas });
    dari = sampai + 1;
  };
  for (let i = 0; i < L.length; i++) {
    const x = L[i];
    let j = i;
    if (L.findIndex((y) => y.bingkai === x.bingkai) === i) {
      // Pembuka kontrak: semua sebelum selector dibaca.
      while (L[j + 1] && L[j + 1].op !== 'CALLDATALOAD' && L[j + 1].bingkai === x.bingkai && !L[j + 1].sumber && !L[j + 1].bantu) j++;
      if (L[j].op === 'PUSH0') j--; // offset milik CALLDATALOAD
      tutup('Persiapan', j);
      // Selector yang cocok: EQ yang hasilnya 1, sampai lompatannya.
      const cocok = ringkas ? L.findIndex((y, n) => n > j && y.bingkai === x.bingkai && y.op === 'EQ' && y.stack.at(-1) === y.stack.at(-2)) : -1;
      if (cocok > 0) {
        while (L[j].op !== 'JUMPI' || j < cocok) j++;
        tutup('Pilih fungsi', j);
      }
    } else if (!tanpaSumber && x.bantu) {
      const fungsi = x.masuk;
      if (fungsi) while (L[j + 1] && !(L[j].keluar && !L[j + 1].bantu)) j++;
      else while (L[j + 1]?.bantu && L[j + 1].bingkai === x.bingkai) j++; // disisipkan optimizer di tempatnya
      const op = L.slice(i, j + 1).map((y) => y.op);
      tutup(fungsi ? BANTU.find(([r]) => r.test(fungsi))?.[1] ?? PEMBANTU
        : op.includes('CALLDATALOAD') ? 'Baca argumen' : op.includes('MSTORE') ? 'Susun jawaban' : PEMBANTU, j);
    } else if (PENTING.test(x.op)) tutup(x.op, i);
    i = j;
  }
  if (dari < L.length) tutup('Selesai', L.length - 1);
  return kartu;
}

/** Tanpa lipatan: satu kartu untuk setiap opcode. */
export const semuaLangkah = (L: Langkah[], nama: Record<string, string>): Kartu[] =>
  L.map((x, i) => ({ judul: x.op, arti: artiKartu(x.op, L, i, nama), dari: i, sampai: i, gas: x.gas }));

/** Hex, dengan desimal untuk angka kecil dan nama untuk alamat yang dikenal. `nama`: alamat huruf kecil ke nama. */
export function tulisAngka(x: bigint, nama: Record<string, string> = {}): string {
  const h = numberToHex(x);
  const ringkas = h.length > 14 ? `${h.slice(0, 10)}…${h.slice(-6)}` : h;
  const siapa = x < 1n << 160n && nama[numberToHex(x, { size: 20 })];
  if (siapa) return `${siapa} (${ringkas})`;
  if (x < 10n) return String(x);
  return x < 1_000_000n ? `${h} (${x.toLocaleString('id-ID')})` : ringkas;
}

/** Isi memory per 32 byte. Yang masih kosong tidak disertakan. */
export function kataMemori(m: Uint8Array): { letak: string; isi: string }[] {
  const h = bytesToHex(m);
  return Array.from({ length: m.length / 32 }, (_, i) => ({ letak: numberToHex(i * 32), isi: slice(h, i * 32, i * 32 + 32) }))
    .filter((k) => !/^0x0*$/.test(k.isi));
}

const KETERANGAN: Record<string, string> = {
  CALLVALUE: 'HYPE yang ikut dikirim', CALLDATASIZE: 'Panjang calldata', RETURNDATASIZE: 'Panjang jawaban terakhir',
  GAS: 'Gas yang tersisa', TIMESTAMP: 'Waktu blok', ADDRESS: 'Alamat kontrak ini', CODESIZE: 'Panjang kode',
};
const BANDING: Record<string, string> = { EQ: 'sama dengan', LT: 'lebih kecil dari', GT: 'lebih besar dari', SLT: 'lebih kecil dari', SGT: 'lebih besar dari' };
const HITUNG: Record<string, string> = { ADD: '+', SUB: '-', MUL: 'x', DIV: '/', MOD: 'sisa bagi', AND: 'AND', OR: 'OR' };

function artiKartu(judul: string, L: Langkah[], i: number, nama: Record<string, string>): string {
  const t = (x: bigint | undefined) => (x === undefined ? '?' : tulisAngka(x, nama));
  const { op, stack, imm, gas, lama, alamat } = L[i];
  const [a, b, c] = [...stack].reverse();
  const hasil = t(L[i + 1]?.stack.at(-1)); // event terbit sebelum opcode berjalan
  const suhu = (dingin: boolean) => (dingin ? 'dingin, karena baru pertama disentuh' : 'hangat, karena sudah disentuh');
  const milik = nama[alamat] ? ` milik ${nama[alamat]}` : '';
  switch (judul) {
    case 'Persiapan': return 'Pembuka buatan compiler: menyiapkan memory. Kalau perlu, HYPE yang tidak diharapkan dan calldata yang terlalu pendek ditolak di sini.';
    case 'Pilih fungsi': return 'Cocokkan selector satu per satu, lalu lompat ke fungsi yang cocok.';
    case 'Baca argumen': return `Periksa panjang calldata, lalu taruh argumennya di stack. Paling atas sekarang ${hasil}.`;
    case 'Susun jawaban': return 'Tulis nilai kembali ke memory, dalam susunan 32 byte.';
    case 'Tambah, lalu periksa luapan':
    case 'Kurangi, lalu periksa luapan':
    case 'Hitung, lalu periksa luapan': return L[i + 1] === undefined ? 'Pemeriksaannya gagal, jadi panggilan ditolak.' : `Hasilnya ${hasil}. Kalau tidak muat di tipenya, panggilan ditolak.`;
    case PEMBANTU: return 'Potongan kode yang ditambahkan compiler.';
    case 'Selesai': return 'Langkah terakhir.';
  }
  if (imm || op === 'PUSH0') return `Taruh ${t(imm ? BigInt(imm) : 0n)} di stack.`;
  if (op.startsWith('DUP')) return `Salin isi stack ke-${op.slice(3)} dari atas.`;
  if (op.startsWith('SWAP')) return `Tukar isi teratas dengan isi ke-${Number(op.slice(4)) + 1} dari atas.`;
  if (op.startsWith('LOG')) return `Terbitkan event dengan ${op.slice(3)} topik dan ${b} byte data.`;
  if (op in BANDING) return `Apakah ${t(a)} ${BANDING[op]} ${t(b)}? ${hasil === '1' ? '1, artinya ya' : '0, artinya tidak'}.`;
  if (op in HITUNG) return `${t(a)} ${HITUNG[op]} ${t(b)} = ${hasil}.`;
  if (op in KETERANGAN) return `${KETERANGAN[op]}: ${hasil}.`;
  switch (op) {
    case 'POP': return 'Buang isi teratas.';
    case 'JUMP': return `Lompat ke ${numberToHex(a)}.`;
    case 'JUMPI': return b === 0n ? `Syaratnya 0, jadi tidak melompat ke ${numberToHex(a)}.` : `Syaratnya bukan 0, jadi melompat ke ${numberToHex(a)}.`;
    case 'JUMPDEST': return 'Tempat mendarat sebuah lompatan.';
    case 'ISZERO': return `Apakah ${t(a)} sama dengan 0? ${hasil}.`;
    case 'NOT': return `Balik semua bit. Hasilnya ${hasil}.`;
    case 'CALLDATALOAD': return `Ambil 32 byte calldata, mulai dari byte ${a}. Hasilnya ${hasil}.`;
    case 'CALLDATACOPY': return `Salin ${c} byte calldata ke memory ${numberToHex(a)}.`;
    case 'SHR': return `Geser ${a} bit ke kanan. Tersisa ${hasil}.`;
    case 'SHL': return `Geser ${a} bit ke kiri. Hasilnya ${hasil}.`;
    case 'MLOAD': return `Baca memory ${numberToHex(a)}. Isinya ${hasil}.`;
    case 'MSTORE': return `Tulis ${t(b)} ke memory ${numberToHex(a)}.`;
    case 'KECCAK256': return `Hash ${b} byte memory, mulai dari ${numberToHex(a)}. Hasilnya ${hasil}.`;
    case 'CALLER': return `Pemanggilnya ${hasil}.`;
    case 'SLOAD': return `Baca slot ${t(a)}${milik}. Isinya ${hasil}. Slotnya ${suhu(gas >= 2100)}.`;
    case 'SSTORE': return `Tulis slot ${t(a)}${milik}: ${t(lama)} menjadi ${t(b)}. Slotnya ${suhu([22_100, 5_000, 2_200].includes(gas))}.`;
    case 'CALL':
    case 'STATICCALL': return `Panggil ${t(b)}. Kode dan storage-nya milik ${t(b)}.`;
    case 'DELEGATECALL': return `Pinjam kode ${t(b)}. Storage-nya tetap${milik}, dan pemanggilnya tidak berubah.`;
    case 'RETURNDATACOPY': return `Salin ${c} byte jawaban ke memory ${numberToHex(a)}.`;
    case 'RETURN': return `Selesai, dan kembalikan ${b} byte dari memory ${numberToHex(a)}.`;
    case 'REVERT': return `Batalkan semua perubahan, dan kembalikan ${b} byte pesan.`;
    case 'STOP': return 'Selesai, tanpa nilai kembali.';
    default: return '';
  }
}
