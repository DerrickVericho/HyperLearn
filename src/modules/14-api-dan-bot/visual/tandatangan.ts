import { concat, keccak256, numberToHex, parseSignature, recoverTypedDataAddress, stringToHex, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

/** Kunci uji publik dari SDK. Siapa pun tahu kunci ini. */
const KUNCI = '0x0123456789012345678901234567890123456789012345678901234567890123';
export const AKUN = privateKeyToAccount(KUNCI);
const VAULT = '0x1719884eb866cb12b2287399b15f7db5e7d775ea';
const NONCE = 1677777606040;

export const SALAH = [
  { id: 'urutan', label: 's ditulis sebelum p' },
  { id: 'nol', label: 'Harga ditulis "1670.10"' },
  { id: 'cloid', label: 'c: "" ikut di-hash' },
  { id: 'nonce', label: 'Nonce di hash lebih 1' },
  { id: 'source', label: 'source "b" untuk mainnet' },
  { id: 'chain', label: 'chainId 999' },
  { id: 'vault', label: 'Vault lupa di-hash' },
] as const;
export type Salah = (typeof SALAH)[number]['id'];

type Nilai = string | number | boolean | Nilai[] | { [kunci: string]: Nilai };

const satu = (n: number) => n.toString(16).padStart(2, '0');

/** Cukup untuk aksi acuan saja: teks, array, dan objek pendek, boolean, dan angka di bawah 128. */
function kemas(v: Nilai): string {
  if (typeof v === 'boolean') return v ? 'c3' : 'c2';
  if (typeof v === 'number') return satu(v);
  if (typeof v === 'string') return satu(0xa0 + v.length) + stringToHex(v).slice(2);
  if (Array.isArray(v)) return satu(0x90 + v.length) + v.map(kemas).join('');
  const isi = Object.entries(v);
  return satu(0x80 + isi.length) + isi.map(([k, x]) => kemas(k) + kemas(x)).join('');
}

/** Satu baris JSON dan byte msgpack miliknya. */
export interface Baris {
  id: string;
  teks: string;
  hex: string;
}

function barisAksi(salah: Salah | undefined): Baris[] {
  const p = salah === 'nol' ? '1670.10' : '1670.1';
  const harga: [string, Nilai] = ['p', p];
  const ukuran: [string, Nilai] = ['s', '0.0147'];
  const order: [string, Nilai][] = [
    ['a', 4],
    ['b', true],
    ...(salah === 'urutan' ? [ukuran, harga] : [harga, ukuran]),
    ['r', false],
    ['t', { limit: { tif: 'Ioc' } }],
    ...(salah === 'cloid' ? [['c', ''] as [string, Nilai]] : []),
  ];
  const pasangan = (k: string, v: Nilai): Baris => ({ id: k, teks: `"${k}": ${JSON.stringify(v)}`, hex: kemas(k) + kemas(v) });
  return [
    { id: 'awal', teks: 'action {', hex: satu(0x83) },
    pasangan('type', 'order'),
    { id: 'orders', teks: '"orders": [ {', hex: kemas('orders') + satu(0x91) + satu(0x80 + order.length) },
    ...order.map(([k, v]) => pasangan(k, v)),
    pasangan('grouping', 'na'),
  ];
}

export interface Sisi {
  baris: Baris[];
  /** Nonce dan vault di badan permintaan. */
  nonceBadan: number;
  vaultBadan?: Hex;
  /** Yang benar-benar masuk ke hash. */
  nonceHash: number;
  vaultHash?: Hex;
  hash: Hex;
  source: 'a' | 'b';
  chainId: number;
}

function sisi(s: Omit<Sisi, 'hash'>): Sisi {
  const byte = `0x${s.baris.map((b) => b.hex).join('')}` as const;
  const vault = s.vaultHash ? concat(['0x01', s.vaultHash]) : '0x00';
  return { ...s, hash: keccak256(concat([byte, numberToHex(s.nonceHash, { size: 8 }), vault])) };
}

/** `server` adalah model: ia menghitung dari JSON yang sudah dirapikan. */
export function susun(salah?: Salah): { klien: Sisi; server: Sisi } {
  const vaultBadan = salah === 'vault' ? VAULT : undefined;
  const benar = { nonceBadan: NONCE, vaultBadan, nonceHash: NONCE, vaultHash: vaultBadan, source: 'a', chainId: 1337 } as const;
  return {
    klien: sisi({
      ...benar,
      baris: barisAksi(salah),
      nonceHash: salah === 'nonce' ? NONCE + 1 : NONCE,
      vaultHash: undefined,
      source: salah === 'source' ? 'b' : 'a',
      chainId: salah === 'chain' ? 999 : 1337,
    }),
    server: sisi({ ...benar, baris: barisAksi(undefined) }),
  };
}

const dataTertanda = (s: Sisi) => ({
  domain: { name: 'Exchange', version: '1', chainId: s.chainId, verifyingContract: '0x0000000000000000000000000000000000000000' },
  types: { Agent: [{ name: 'source', type: 'string' }, { name: 'connectionId', type: 'bytes32' }] },
  primaryType: 'Agent',
  message: { source: s.source, connectionId: s.hash },
}) as const;

/** Klien menandatangani datanya sendiri. Server memulihkan alamat dari tanda tangan itu dan datanya sendiri. */
export async function tandaDanPulihkan(salah?: Salah) {
  const { klien, server } = susun(salah);
  const signature = await AKUN.signTypedData(dataTertanda(klien));
  const alamat = await recoverTypedDataAddress({ ...dataTertanda(server), signature });
  const { r, s, yParity } = parseSignature(signature);
  return { r, s, v: 27 + yParity, alamat };
}

/** Baris yang isinya atau urutannya tidak sama dengan di lajur lain. */
export function barisBeda(ini: Baris[], lain: Baris[]): Set<string> {
  const urutan = (a: Baris[], b: Baris[]) => a.map((x) => x.id).filter((id) => b.some((y) => y.id === id));
  const u = urutan(ini, lain);
  const v = urutan(lain, ini);
  return new Set(ini.filter((x) => lain.find((y) => y.id === x.id)?.hex !== x.hex || u.indexOf(x.id) !== v.indexOf(x.id)).map((x) => x.id));
}

/** Apakah tiap langkah berbeda: JSON, byte msgpack, hash, Agent beserta domainnya. */
export function bedaLangkah({ klien, server }: ReturnType<typeof susun>): boolean[] {
  const teks = (s: Sisi) => JSON.stringify([s.baris.map((b) => b.teks), s.nonceBadan, s.vaultBadan]);
  const byte = (s: Sisi) => s.baris.map((b) => b.hex).join('');
  return [
    teks(klien) !== teks(server),
    byte(klien) !== byte(server),
    klien.hash !== server.hash,
    klien.hash !== server.hash || klien.source !== server.source || klien.chainId !== server.chainId,
  ];
}
