// EVM di dalam browser dengan HyperCore tiruan.
import { createCustomCommon, Hardfork, Mainnet } from '@ethereumjs/common';
import { createEVM, EVMError, type EVM, type ExecResult, type InterpreterStep, type PrecompileInput } from '@ethereumjs/evm';
import { bytesToHex, createAccount, createAddressFromString, hexToBytes } from '@ethereumjs/util';
import { KODE_CORE_WRITER } from './core-writer';
import { KODE_WHYPE } from './whype';
import {
  decodeAbiParameters,
  decodeErrorResult,
  decodeEventLog,
  decodeFunctionResult,
  encodeAbiParameters,
  encodeDeployData,
  encodeErrorResult,
  encodeFunctionData,
  hexToBigInt,
  numberToHex,
  pad,
  slice,
  stringToHex,
  toFunctionSelector,
  type Abi,
  type Address,
  type Hex,
} from 'viem';

/** State HyperCore yang bisa dibaca kontrak. Harga memakai format mentah precompile. */
export interface HyperCoreTiruan {
  oraclePx: Record<number, bigint>;
  blokL1: bigint;
  /** Jawaban mentah precompile lain. Kuncinya `0x80a:0x<input>`. */
  bacaan?: Record<string, Hex>;
}

export interface HasilPanggilan {
  berhasil: boolean;
  /** Nilai kembali yang sudah di-decode. */
  nilai?: unknown;
  /** Penyebab gagal, dalam bentuk yang bisa dibaca. */
  sebab?: string;
  /** Gas eksekusi saja, tanpa biaya dasar transaksi. */
  gas: bigint;
  event: { nama: string; args: Record<string, unknown> }[];
}

/** Satu opcode, dicatat tepat sebelum berjalan. Isi stack paling atas ada di akhir daftar. */
export interface LangkahMentah {
  pc: number;
  op: string;
  /** Nilai yang ditulis sesudah PUSH. */
  imm?: Hex;
  gas: number;
  dalam: number;
  /** Pemilik storage, dan pemilik kode. Berbeda saat delegatecall. Huruf kecil. */
  alamat: Address;
  alamatKode: Address;
  stack: bigint[];
  memori: Uint8Array;
  /** Untuk SLOAD dan SSTORE: isi slot sebelum opcode ini. */
  lama?: bigint;
}

export const AKUN: Address = '0x00000000000000000000000000000000000a11ce';
/** Akun contoh di simulator. Ani adalah pengirim bawaan. */
export const AKUN_CONTOH: Record<string, Address> = {
  Ani: AKUN,
  Budi: '0x0000000000000000000000000000000000000b0d',
  Citra: '0x00000000000000000000000000000000000c174a',
};
const SALDO_AWAL = 10_000n * 10n ** 18n;
/** Read precompile yang ada di L1Read.sol: 0x800 sampai 0x814. */
const PRECOMPILE_BACA = Array.from({ length: 0x15 }, (_, i) => 0x800 + i);
/** Bytecode-nya sama di kedua jaringan. Kontrak ini hanya menerbitkan event RawAction. */
export const CORE_WRITER: Address = '0x3333333333333333333333333333333333333333';
/** Alamat cheatcode Foundry. Alamatnya sama di forge test, jadi tes.sol tetap bisa dipindah. */
const VM = '0x7109709ecfa91a80626ff3989d68f67f5b1dd12d' as const;
export const WHYPE: Address = '0x5555555555555555555555555555555555555555';
/** 2026-12-25 00:00:00 UTC. */
export const WAKTU_AWAL = 1_798_156_800n;
const SEL = {
  warp: toFunctionSelector('warp(uint256)'),
  rekam: toFunctionSelector('recordLogs()'),
  ambil: toFunctionSelector('getRecordedLogs()'),
  tiru: toFunctionSelector('mockCall(address,bytes,bytes)'),
  tiruGagal: toFunctionSelector('mockCallRevert(address,bytes,bytes)'),
  hapusTiruan: toFunctionSelector('clearMockedCalls()'),
};
/** Jawaban yang diatur tes. `jawaban` kosong (undefined) berarti panggilan ditolak. */
interface Tiruan { ke: string; data: Hex; jawaban?: Hex }
const TIPE_LOG = [{ type: 'tuple[]', components: [
  { name: 'topics', type: 'bytes32[]' }, { name: 'data', type: 'bytes' }, { name: 'emitter', type: 'address' },
] }] as const;
type Log = { topics: Hex[]; data: Hex; emitter: Address };

/** Precompile standar Cancun (0x01 sampai 0x0a) ditambah precompile HyperCore. */
const ALAMAT_PRECOMPILE = [...Array.from({ length: 10 }, (_, i) => numberToHex(i + 1, { size: 20 })), ...PRECOMPILE_BACA.map((n) => numberToHex(n, { size: 20 }))];
export const GAS_BLOK_KECIL = 3_000_000n;
export const GAS_BLOK_BESAR = 30_000_000n;

/**
 * Biaya 1000 + 33 * (input + output) diukur lewat eth_call di mainnet dan testnet, 27-12-2026.
 * Docs resmi menulis 2000 + 65 * (input + output), sekitar dua kali hasil ukur.
 * Input yang ditolak menghabiskan semua gas yang diberikan. Input kepanjangan diterima, ekornya diabaikan.
 */
function precompileBaca(nomor: number, core: HyperCoreTiruan, tiruan: Tiruan[]) {
  const alamat = numberToHex(nomor, { size: 20 });
  return ({ data, gasLimit }: PrecompileInput): ExecResult => {
    const hex = bytesToHex(data);
    // Sama dengan Foundry: awalan data cukup cocok, dan tiruan terpanjang menang. Yang terbaru menang kalau sama panjang.
    const t = tiruan.filter((x) => x.ke === alamat && hex.startsWith(x.data)).sort((a, b) => b.data.length - a.data.length)[0];
    const kembali = t ? t.jawaban : jawabanCore(core, nomor, hex);
    const gas = 1000n + 33n * BigInt(data.length + (kembali ? kembali.length / 2 - 1 : 0));
    if (kembali === undefined || gas > gasLimit) {
      return {
        returnValue: new Uint8Array(0),
        executionGasUsed: gasLimit,
        exceptionError: new EVMError(EVMError.errorMessages.OUT_OF_RANGE),
      };
    }
    return { returnValue: hexToBytes(kembali), executionGasUsed: gas };
  };
}

function jawabanCore(core: HyperCoreTiruan, nomor: number, hex: Hex): Hex | undefined {
  if (nomor === 0x809) return numberToHex(core.blokL1, { size: 32 });
  const input = Object.keys(core.bacaan ?? {}).find((k) => { const [n, d] = k.split(':'); return Number(n) === nomor && hex.startsWith(d!); });
  if (nomor === 0x807 && hex.length >= 66) {
    const px = core.oraclePx[Number(hexToBigInt(slice(hex, 0, 32)))];
    if (px !== undefined) return numberToHex(px, { size: 32 });
  }
  return input === undefined ? undefined : core.bacaan![input];
}

function tolak(pesan: string): ExecResult {
  const abi = [{ type: 'error', name: 'Error', inputs: [{ name: 'pesan', type: 'string' }] }] as const;
  return { returnValue: hexToBytes(encodeErrorResult({ abi, args: [pesan] })), executionGasUsed: 0n, exceptionError: new EVMError(EVMError.errorMessages.REVERT) };
}

export class Simulator {
  private dalam = 0;
  private constructor(
    private evm: EVM,
    readonly core: HyperCoreTiruan,
    private blok: { header: { timestamp: bigint } },
    private rekaman: Log[],
  ) {
    // Log panggilan yang gagal sudah dikosongkan EVM, jadi yang terekam hanya yang benar-benar terbit.
    evm.events.on('beforeMessage', () => { this.dalam++; });
    evm.events.on('afterMessage', (r) => {
      this.dalam--;
      if (this.dalam !== 1) return; // panggilan langsung dari kontrak tes; log anaknya sudah termasuk
      for (const [a, t, d] of r.execResult.logs ?? [])
        this.rekaman.push({ topics: t.map((x) => bytesToHex(x)), data: bytesToHex(d), emitter: bytesToHex(a) });
    });
  }

  /** `tanpaBatasUkuran` meniru forge test, yang tidak memakai batas kontrak 24 KB. */
  static async buat(core: HyperCoreTiruan, tanpaBatasUkuran = false): Promise<Simulator> {
    const blok = {
      header: {
        number: 1n, coinbase: createAddressFromString(numberToHex(0, { size: 20 })), timestamp: WAKTU_AWAL, difficulty: 0n,
        prevRandao: new Uint8Array(32), gasLimit: GAS_BLOK_BESAR, baseFeePerGas: 0n, slotNumber: 0n, getBlobGasPrice: () => undefined,
      },
    };
    const rekaman: Log[] = [];
    const tiruan: Tiruan[] = [];
    const evm = await createEVM({
      common: createCustomCommon({ chainId: 999 }, Mainnet, { hardfork: Hardfork.Cancun }),
      allowUnlimitedContractSize: tanpaBatasUkuran,
      allowUnlimitedInitCodeSize: tanpaBatasUkuran,
      customPrecompiles: [
        {
          address: VM,
          function: ({ data }: PrecompileInput): ExecResult => {
            const hex = bytesToHex(data);
            const sel = slice(hex, 0, 4);
            let kembali: Hex = '0x';
            if (sel === SEL.warp) blok.header.timestamp = hexToBigInt(slice(hex, 4));
            else if (sel === SEL.rekam) rekaman.length = 0;
            else if (sel === SEL.ambil) kembali = encodeAbiParameters(TIPE_LOG, [rekaman.splice(0)]);
            else if (sel === SEL.hapusTiruan) tiruan.length = 0;
            else if (sel === SEL.tiru || sel === SEL.tiruGagal) {
              const [ke, d, j] = decodeAbiParameters([{ type: 'address' }, { type: 'bytes' }, { type: 'bytes' }], slice(hex, 4));
              if (!PRECOMPILE_BACA.includes(Number(ke))) return tolak('mockCall di web ini hanya untuk alamat 0x800 sampai 0x814');
              tiruan.unshift({ ke: ke.toLowerCase(), data: d, jawaban: sel === SEL.tiru ? j : undefined });
            } else return tolak('cheatcode ini belum ada di web');
            return { returnValue: hexToBytes(kembali), executionGasUsed: 0n };
          },
        },
        ...PRECOMPILE_BACA.map((n) => ({ address: numberToHex(n, { size: 20 }), function: precompileBaca(n, core, tiruan) })),
      ],
    });
    const sim = new Simulator(evm, core, blok, rekaman);
    for (const a of Object.values(AKUN_CONTOH)) await sim.isiSaldo(a, SALDO_AWAL);
    // Solidity memeriksa ada tidaknya kode sebelum memanggil fungsi tanpa nilai kembali.
    await evm.stateManager.putCode(createAddressFromString(VM), hexToBytes('0x00'));
    await evm.stateManager.putCode(createAddressFromString(CORE_WRITER), hexToBytes(KODE_CORE_WRITER));
    const w = createAddressFromString(WHYPE);
    await evm.stateManager.putCode(w, hexToBytes(KODE_WHYPE));
    // string pendek: teks di kiri, panjang x 2 di byte terakhir. Isinya sama dengan slot 0-2 di mainnet.
    const teks = (t: string) => hexToBytes(`${pad(stringToHex(t), { dir: 'right', size: 31 })}${(t.length * 2).toString(16).padStart(2, '0')}`);
    await evm.stateManager.putStorage(w, hexToBytes(numberToHex(0, { size: 32 })), teks('Wrapped HYPE'));
    await evm.stateManager.putStorage(w, hexToBytes(numberToHex(1, { size: 32 })), teks('WHYPE'));
    await evm.stateManager.putStorage(w, hexToBytes(numberToHex(2, { size: 32 })), hexToBytes(numberToHex(18, { size: 32 })));
    return sim;
  }

  get waktu() { return this.blok.header.timestamp; }
  majukanWaktu(detik: bigint) { this.blok.header.timestamp += detik; }

  /** Mengirim HYPE tanpa memanggil fungsi, seperti tombol Send di wallet. */
  async kirim(ke: Address, abi: Abi, nilai: bigint, dari = AKUN): Promise<HasilPanggilan> {
    const { execResult: x } = await this.jalankan({ ke, data: '0x', nilai, dari });
    if (x.exceptionError) return { berhasil: false, sebab: bacaSebab(x, abi), gas: x.executionGasUsed, event: [] };
    return { berhasil: true, gas: x.executionGasUsed, event: (x.logs ?? []).flatMap(([, t, d]) => bacaEvent(abi, t, d)) };
  }

  async isiSaldo(alamat: Address, wei: bigint) {
    const a = createAddressFromString(alamat);
    const akun = (await this.evm.stateManager.getAccount(a)) ?? createAccount({});
    akun.balance = wei;
    await this.evm.stateManager.putAccount(a, akun);
  }

  async saldo(alamat: Address): Promise<bigint> {
    return (await this.evm.stateManager.getAccount(createAddressFromString(alamat)))?.balance ?? 0n;
  }

  async slot(alamat: Address, slot: Hex): Promise<Hex> {
    const isi = await this.evm.stateManager.getStorage(createAddressFromString(alamat), hexToBytes(slot));
    return pad(bytesToHex(isi), { size: 32 });
  }

  async deploy(k: { abi: Abi; bytecode: Hex }, args: unknown[] = [], nilai = 0n, dari = AKUN) {
    const data = encodeDeployData({ abi: k.abi, bytecode: k.bytecode, args });
    const r = await this.jalankan({ data, nilai, dari, gas: GAS_BLOK_BESAR });
    if (r.execResult.exceptionError || !r.createdAddress) {
      throw new Error(`Deploy gagal: ${bacaSebab(r.execResult, k.abi)}`);
    }
    return r.createdAddress.toString() as Address;
  }

  async panggil(
    ke: Address,
    abi: Abi,
    fungsi: string,
    args: unknown[] = [],
    opsi: { nilai?: bigint; dari?: Address; gas?: bigint } = {},
  ): Promise<HasilPanggilan> {
    const data = encodeFunctionData({ abi, functionName: fungsi, args });
    const { execResult: x } = await this.jalankan({ ke, data, ...opsi });
    if (x.exceptionError) return { berhasil: false, sebab: bacaSebab(x, abi), gas: x.executionGasUsed, event: [] };
    return {
      berhasil: true,
      nilai: decodeFunctionResult({ abi, functionName: fungsi, data: bytesToHex(x.returnValue) }),
      gas: x.executionGasUsed,
      event: (x.logs ?? []).flatMap(([, topik, isi]) => bacaEvent(abi, topik, isi)),
    };
  }

  /** Sama dengan panggil(), ditambah catatan setiap opcode. */
  async telusuri(...panggilan: Parameters<Simulator['panggil']>): Promise<{ hasil: HasilPanggilan; langkah: LangkahMentah[] }> {
    const langkah: LangkahMentah[] = [];
    const catat = async (e: InterpreterStep, lanjut?: () => void) => {
      const op = e.opcode.name;
      const slot = op === 'SLOAD' || op === 'SSTORE' ? e.stack.at(-1) : undefined;
      langkah.push({
        pc: e.pc, op,
        imm: e.immediate?.length ? bytesToHex(e.immediate) : undefined,
        gas: Number(e.opcode.dynamicFee ?? e.opcode.fee), // dynamicFee sudah termasuk biaya dasar
        dalam: e.depth,
        alamat: e.address.toString().toLowerCase() as Address,
        alamatKode: e.codeAddress.toString().toLowerCase() as Address,
        stack: [...e.stack],
        memori: e.memory.slice(),
        lama: slot === undefined ? undefined : hexToBigInt(await this.slot(e.address.toString() as Address, numberToHex(slot, { size: 32 }))),
      });
      lanjut?.();
    };
    this.evm.events.on('step', catat);
    try {
      return { hasil: await this.panggil(...panggilan), langkah };
    } finally {
      this.evm.events.off('step', catat);
    }
  }

  private async jalankan(o: { ke?: Address; data: Hex; nilai?: bigint; dari?: Address; gas?: bigint }) {
    // Precompile dan pihak transaksi selalu "hangat" (akses 100 gas, bukan 2600).
    // cleanup() menghapus daftar ini, jadi dipasang ulang untuk setiap transaksi.
    const hangat = [...ALAMAT_PRECOMPILE, o.dari ?? AKUN, ...(o.ke ? [o.ke] : [])];
    for (const a of hangat) this.evm.journal.addAlwaysWarmAddress(a.toLowerCase());
    const hasil = await this.evm.runCall({
      caller: createAddressFromString(o.dari ?? AKUN),
      to: o.ke ? createAddressFromString(o.ke) : undefined,
      data: hexToBytes(o.data),
      value: o.nilai ?? 0n,
      gasLimit: o.gas ?? GAS_BLOK_KECIL,
      block: this.blok as never,
    });
    // Setiap panggilan dianggap satu transaksi: alamat "hangat", nilai awal slot, dan transient storage direset.
    await this.evm.journal.cleanup();
    this.evm.stateManager.originalStorageCache.clear(); // cleanup() tidak mengosongkannya, dan SSTORE menjadi terlalu murah
    this.evm.transientStorage.clear();
    return hasil;
  }
}

function bacaEvent(abi: Abi, topik: Uint8Array[], isi: Uint8Array) {
  try {
    const e = decodeEventLog({ abi, topics: topik.map((t) => bytesToHex(t)) as [Hex, ...Hex[]], data: bytesToHex(isi) });
    return [{ nama: String(e.eventName), args: (e.args ?? {}) as Record<string, unknown> }];
  } catch {
    return []; // event milik kontrak lain yang ABI-nya tidak dikenal
  }
}

const PANIC: Record<string, string> = {
  '1': 'assert gagal',
  '17': 'angka meluap (overflow/underflow)',
  '18': 'dibagi nol',
  '50': 'indeks array di luar batas',
};

const SEBAB_EVM: Record<string, string> = { 'out of gas': 'gas habis', 'insufficient balance': 'saldo HYPE pengirim tidak cukup' };

function bacaSebab(x: ExecResult, abi: Abi): string {
  const galat = x.exceptionError?.error;
  if (galat !== 'revert') return SEBAB_EVM[galat ?? ''] ?? galat ?? 'gagal';
  if (x.returnValue.length === 0) return 'revert tanpa pesan';
  try {
    const e = decodeErrorResult({ abi, data: bytesToHex(x.returnValue) });
    if (e.errorName === 'Error') return String(e.args?.[0]);
    if (e.errorName === 'Panic') return PANIC[String(e.args?.[0])] ?? `panic ${e.args?.[0]}`;
    return `${e.errorName}(${(e.args ?? []).map(String).join(', ')})`;
  } catch {
    return `revert ${bytesToHex(x.returnValue)}`;
  }
}
