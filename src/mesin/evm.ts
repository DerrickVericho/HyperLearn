// EVM di dalam browser dengan HyperCore tiruan.
import { createCustomCommon, Hardfork, Mainnet } from '@ethereumjs/common';
import { createEVM, EVMError, type EVM, type ExecResult, type PrecompileInput } from '@ethereumjs/evm';
import { bytesToHex, createAccount, createAddressFromString, hexToBytes } from '@ethereumjs/util';
import {
  decodeErrorResult,
  decodeEventLog,
  decodeFunctionResult,
  encodeDeployData,
  encodeFunctionData,
  hexToBigInt,
  numberToHex,
  pad,
  type Abi,
  type Address,
  type Hex,
} from 'viem';

/** State HyperCore yang bisa dibaca kontrak. Harga memakai format mentah precompile. */
export interface HyperCoreTiruan {
  oraclePx: Record<number, bigint>;
  blokL1: bigint;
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

export const AKUN: Address = '0x00000000000000000000000000000000000a11ce';
/** Akun contoh di simulator. Ani adalah pengirim bawaan. */
export const AKUN_CONTOH: Record<string, Address> = {
  Ani: AKUN,
  Budi: '0x0000000000000000000000000000000000000b0d',
  Citra: '0x00000000000000000000000000000000000c174a',
};
const SALDO_AWAL = 10_000n * 10n ** 18n;
const ORACLE_PX = numberToHex(0x807, { size: 20 });
const BLOK_L1 = numberToHex(0x809, { size: 20 });
/** Precompile standar Cancun (0x01 sampai 0x0a) ditambah precompile HyperCore. */
const ALAMAT_PRECOMPILE = [...Array.from({ length: 10 }, (_, i) => numberToHex(i + 1, { size: 20 })), ORACLE_PX, BLOK_L1];
export const GAS_BLOK_KECIL = 3_000_000n;
export const GAS_BLOK_BESAR = 30_000_000n;

/**
 * Biaya 1000 + 33 * (input + output) diukur lewat eth_call di mainnet dan testnet, 25-12-2026.
 * Docs resmi menulis 2000 + 65 * (input + output), sekitar dua kali hasil ukur.
 * Input salah menghabiskan semua gas yang diberikan.
 */
function precompileBaca(baca: (data: Uint8Array) => bigint | undefined) {
  return ({ data, gasLimit }: PrecompileInput): ExecResult => {
    const nilai = baca(data);
    const gas = 1000n + 33n * BigInt(data.length + 32);
    if (nilai === undefined || gas > gasLimit) {
      return {
        returnValue: new Uint8Array(0),
        executionGasUsed: gasLimit,
        exceptionError: new EVMError(EVMError.errorMessages.OUT_OF_RANGE),
      };
    }
    return { returnValue: hexToBytes(numberToHex(nilai, { size: 32 })), executionGasUsed: gas };
  };
}

export class Simulator {
  private constructor(
    private evm: EVM,
    readonly core: HyperCoreTiruan,
  ) {}

  static async buat(core: HyperCoreTiruan): Promise<Simulator> {
    const evm = await createEVM({
      common: createCustomCommon({ chainId: 999 }, Mainnet, { hardfork: Hardfork.Cancun }),
      customPrecompiles: [
        {
          address: ORACLE_PX,
          function: precompileBaca((data) =>
            data.length === 32 ? core.oraclePx[Number(hexToBigInt(bytesToHex(data)))] : undefined,
          ),
        },
        {
          address: BLOK_L1,
          function: precompileBaca((data) => (data.length === 0 ? core.blokL1 : undefined)),
        },
      ],
    });
    const sim = new Simulator(evm, core);
    for (const a of Object.values(AKUN_CONTOH)) await sim.isiSaldo(a, SALDO_AWAL);
    return sim;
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
    });
    // Setiap panggilan dianggap satu transaksi: alamat "hangat" dan transient storage direset.
    await this.evm.journal.cleanup();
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

function bacaSebab(x: ExecResult, abi: Abi): string {
  const galat = x.exceptionError?.error;
  if (galat !== 'revert') return galat === 'out of gas' ? 'gas habis' : (galat ?? 'gagal');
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
