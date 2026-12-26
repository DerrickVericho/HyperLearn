// Panggilan asli ke read precompile oracle perp: 0x80a lalu 0x807. Hanya membaca, tanpa data pengguna.
import { kata } from './harga';

export const RPC = {
  mainnet: 'https://rpc.hyperliquid.xyz/evm',
  testnet: 'https://rpc.hyperliquid-testnet.xyz/evm',
};
export type Jaringan = keyof typeof RPC;

export type Hasil =
  | { keadaan: 'berhasil'; coin: string; sz: number; hex: string }
  | { keadaan: 'nol'; coin: string }
  | { keadaan: 'ditolak' }
  | { keadaan: 'batas' }
  | { keadaan: 'putus'; sebab: string };

/** Index perp dari isian: bilangan bulat 0 sampai 4294967295 (uint32), selain itu undefined. */
export function bacaIndex(teks: string): number | undefined {
  const t = teks.trim();
  return /^\d{1,10}$/.test(t) && Number(t) <= 0xffffffff ? Number(t) : undefined;
}

/** Ambil `coin` dan `szDecimals` dari jawaban 0x80a (hex tanpa 0x). Melempar kalau bentuknya lain. */
export function bacaInfo(hex: string): { coin: string; sz: number } {
  const angka = (byte: number) => {
    const n = Number(BigInt(`0x${hex.slice(byte * 2, byte * 2 + 64)}`));
    if (!(n <= hex.length / 2)) throw new Error('Jawaban 0x80a tidak terbaca.');
    return n;
  };
  const awal = angka(0);
  const namaDi = awal + angka(awal);
  const panjang = angka(namaDi);
  const sz = angka(awal + 64);
  const isi = hex.slice((namaDi + 32) * 2, (namaDi + 32 + panjang) * 2);
  if (isi.length !== panjang * 2 || sz > 6) throw new Error('Jawaban 0x80a tidak terbaca.');
  const coin = new TextDecoder().decode(Uint8Array.from(isi.match(/../g) ?? [], (b) => parseInt(b, 16)));
  return { coin, sz };
}

class Gagal extends Error {
  constructor(readonly hasil: Hasil) { super(); }
}

async function baca(url: string, alamat: number, index: number, henti: AbortSignal): Promise<string> {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0', id: 1, method: 'eth_call',
      params: [{ to: `0x${alamat.toString(16).padStart(40, '0')}`, data: `0x${kata(index)}` }, 'latest'],
    }),
    signal: AbortSignal.any([henti, AbortSignal.timeout(8000)]),
  });
  if (r.status === 429) throw new Gagal({ keadaan: 'batas' });
  const teks = await r.text();
  let j: { result?: unknown; error?: { code?: unknown; message?: unknown } } | null = null;
  try { j = JSON.parse(teks); } catch { /* dilaporkan di bawah */ }
  if (j?.error?.code === -32003) throw new Gagal({ keadaan: 'ditolak' });
  if (r.ok && typeof j?.result === 'string' && /^0x([0-9a-f]{64})+$/i.test(j.result)) return j.result.slice(2);
  throw new Error(`HTTP ${r.status}. Isi jawaban: ${teks.slice(0, 200) || '(kosong)'}`);
}

export async function panggilOracle(jaringan: Jaringan, index: number, henti: AbortSignal): Promise<Hasil> {
  try {
    const { coin, sz } = bacaInfo(await baca(RPC[jaringan], 0x80a, index, henti));
    const hex = await baca(RPC[jaringan], 0x807, index, henti);
    return BigInt(`0x${hex}`) === 0n ? { keadaan: 'nol', coin } : { keadaan: 'berhasil', coin, sz, hex };
  } catch (e) {
    if (e instanceof Gagal) return e.hasil;
    const sebab =
      e instanceof DOMException && e.name === 'TimeoutError' ? 'Tidak ada jawaban dalam 8 detik.'
      : e instanceof TypeError ? 'Jaringan tidak tersambung, atau permintaannya diblokir.'
      : e instanceof Error ? e.message : String(e);
    return { keadaan: 'putus', sebab };
  }
}
