// Bagian compiler yang sama untuk browser dan Node: menyusun masukan dan membaca keluaran solc.
import type { Abi, Hex } from 'viem';
import { lengkapi } from './pustaka';
import type { TataLetak } from './storage';

export interface Galat {
  tingkat: 'error' | 'warning' | 'info';
  pesan: string;
}

export interface Kontrak {
  abi: Abi;
  bytecode: Hex;
  tataLetak: TataLetak;
  /** Hanya ada kalau di-compile dengan pilihan `jejak`. */
  jejak?: {
    kode: Hex;
    peta: string;
    /** Nomor berkas kontrak ini, dan nomor berkas kode bantu buatan compiler. */
    berkas: number;
    bantu: number[];
    /** Letak masuk setiap fungsi buatan compiler: pc ke nama. */
    masuk: Record<number, string>;
  };
}

export interface HasilCompile {
  berhasil: boolean;
  galat: Galat[];
  /** Kunci: "File.sol:NamaKontrak" */
  kontrak: Record<string, Kontrak>;
}

/** Mengirim standard JSON ke solc dan mengembalikan standard JSON hasilnya. */
export type Solc = (input: string) => Promise<string>;

/** `jejak`: optimizer menyala, dan keluarannya memuat peta opcode ke kode sumber untuk Penelusur. */
export async function compile(solc: Solc, sumber: Record<string, string>, jejak = false): Promise<HasilCompile> {
  const input = {
    language: 'Solidity',
    sources: Object.fromEntries(Object.entries(await lengkapi(sumber)).map(([nama, content]) => [nama, { content }])),
    settings: {
      evmVersion: 'cancun', // HyperEVM memakai Cancun
      optimizer: { enabled: jejak, runs: 200 },
      // Pustaka hanya dibaca. Yang menghasilkan bytecode cukup file milik kita.
      outputSelection: Object.fromEntries(Object.keys(sumber).map((f) => [f, { '*': ['abi', 'evm.bytecode.object', 'storageLayout', ...(jejak ? ['evm.deployedBytecode'] : [])] }])),
    },
  };
  const output = JSON.parse(await solc(JSON.stringify(input)));

  const galat: Galat[] = (output.errors ?? []).map((e: any) => ({
    tingkat: e.severity,
    pesan: e.formattedMessage ?? e.message,
  }));
  const kontrak: Record<string, Kontrak> = {};
  for (const [file, isi] of Object.entries<any>(output.contracts ?? {})) {
    for (const [nama, k] of Object.entries<any>(isi)) {
      if (!k.evm) continue; // error tahap akhir, misalnya "Stack too deep": kontrak ada tanpa bytecode
      kontrak[`${file}:${nama}`] = { abi: k.abi, bytecode: `0x${k.evm.bytecode.object}`, tataLetak: k.storageLayout };
      const d = jejak && k.evm.deployedBytecode;
      if (d) {
        kontrak[`${file}:${nama}`].jejak = {
          kode: `0x${d.object}`, peta: d.sourceMap, berkas: output.sources[file].id,
          bantu: (d.generatedSources ?? []).map((g: any) => g.id),
          masuk: Object.fromEntries(Object.entries<any>(d.functionDebugData ?? {}).filter(([, f]) => f.entryPoint).map(([n, f]) => [f.entryPoint, n])),
        };
      }
    }
  }
  return { berhasil: !galat.some((g) => g.tingkat === 'error'), galat, kontrak };
}
