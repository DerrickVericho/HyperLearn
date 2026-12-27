// Lab TypeScript: periksa tipe kode pelajar bersama tes.ts, lalu jalankan setiap fungsi test_...().
// Dipakai worker di browser dan vitest di Node, jadi hasilnya sama.
import ts from 'typescript';
import * as viem from 'viem';
import * as akun from 'viem/accounts';
import type { HasilLab, HasilTes } from './lab';
import tipeViem from './viem-mini.txt?raw';

const LIB = import.meta.glob<string>(
  ['/node_modules/typescript/lib/lib.es*.d.ts', '/node_modules/typescript/lib/lib.decorators*.d.ts'],
  { query: '?raw', import: 'default', eager: true },
);
const MODUL: Record<string, object> = {
  viem: {
    keccak256: viem.keccak256, toHex: viem.toHex, toBytes: viem.toBytes, hexToBytes: viem.hexToBytes,
    bytesToHex: viem.bytesToHex, concat: viem.concat, hashTypedData: viem.hashTypedData,
    recoverTypedDataAddress: viem.recoverTypedDataAddress, parseSignature: viem.parseSignature,
    parseUnits: viem.parseUnits, formatUnits: viem.formatUnits,
  },
  'viem/accounts': { privateKeyToAccount: akun.privateKeyToAccount },
};
const OPSI: ts.CompilerOptions = {
  strict: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.CommonJS,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.es2022.d.ts'],
  types: [],
};

const parse = (nama: string, isi: string) => ts.createSourceFile(nama, isi, ts.ScriptTarget.ES2022, true);
const TETAP = new Map<string, ts.SourceFile>(); // pustaka tipe cukup dibaca sekali
function sumberTetap(nama: string) {
  const isi = nama === '/viem-mini.d.ts' ? tipeViem : LIB[`/node_modules/typescript/lib/${nama.slice(1)}`];
  if (isi !== undefined && !TETAP.has(nama)) TETAP.set(nama, parse(nama, isi));
  return TETAP.get(nama);
}

function kompilasi(kode: string, tes: string) {
  const milik = new Map([['/lab.ts', parse('/lab.ts', kode)], ['/tes.ts', parse('/tes.ts', tes)]]);
  const keluaran: Record<string, string> = {};
  const ambil = (n: string) => milik.get(n) ?? sumberTetap(n);
  const host: ts.CompilerHost = {
    getSourceFile: ambil,
    fileExists: (n) => ambil(n) !== undefined,
    readFile: (n) => ambil(n)?.text,
    writeFile: (n, isi) => { keluaran[n] = isi; },
    getDefaultLibFileName: () => '/lib.es2022.d.ts',
    getDefaultLibLocation: () => '/',
    getCurrentDirectory: () => '/',
    getCanonicalFileName: (n) => n,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
  };
  const program = ts.createProgram(['/viem-mini.d.ts', '/lab.ts', '/tes.ts'], OPSI, host);
  const galat = ts.getPreEmitDiagnostics(program).map((d) => {
    const isi = ts.flattenDiagnosticMessageText(d.messageText, '\n');
    if (!d.file || d.start === undefined) return isi;
    const { line, character } = d.file.getLineAndCharacterOfPosition(d.start);
    const baris = d.file.text.split('\n')[line].trim();
    return `${d.file.fileName === '/lab.ts' ? `Baris ${line + 1}, kolom ${character + 1}` : 'Di tes'}: ${isi}\n    ${baris}`;
  });
  if (galat.length === 0) program.emit();
  return { galat, keluaran };
}

/** Memuat lab.js dan tes.js dari awal, supaya tes tidak saling memengaruhi. */
function muat(keluaran: Record<string, string>): Record<string, unknown> {
  const buka = (nama: string): Record<string, unknown> => {
    const exports = {};
    const require = (m: string) => {
      if (m === './lab') return (lab ??= buka('/lab.js'));
      if (m in MODUL) return MODUL[m];
      throw new Error(`Modul "${m}" tidak tersedia di lab ini`);
    };
    let lab: object | undefined;
    new Function('exports', 'require', keluaran[nama])(exports, require);
    return exports;
  };
  return buka('/tes.js');
}

/** `kode` tersedia untuk tes sebagai "./lab". `mulai` dipanggil sebelum tiap tes, supaya yang macet bisa disebut namanya. */
export async function jalankanLabTs(kode: string, tes: string, mulai?: (nama: string) => void): Promise<HasilLab> {
  const { galat, keluaran } = kompilasi(kode, tes);
  if (galat.length > 0) {
    return { terkompilasi: false, galat: galat.map((pesan) => ({ tingkat: 'error', pesan })), tes: [], lulus: false };
  }
  const namaTes = [...tes.matchAll(/^export (?:async )?function (test\w*)/gm)].map((m) => m[1]);
  if (namaTes.length === 0) throw new Error('tes.ts tidak punya fungsi test_...()');
  const daftar: HasilTes[] = [];
  for (const nama of namaTes) {
    mulai?.(nama);
    try {
      await (muat(keluaran)[nama] as () => unknown)();
      daftar.push({ nama, lulus: true });
    } catch (e) {
      daftar.push({ nama, lulus: false, sebab: e instanceof Error ? e.message : String(e) });
    }
  }
  return { terkompilasi: true, galat: [], tes: daftar, lulus: daftar.every((t) => t.lulus) };
}
