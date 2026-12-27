import { useReducer, useRef, useState } from 'react';
import { BaseError, ContractFunctionRevertedError } from 'viem';
import type { Hex } from 'viem';
import { publik, rantai } from './rantai';
import { berikutnya, ditolakPengguna } from './status';
import type { Kejadian } from './status';

function jelaskan(galat: unknown): string {
  if (!(galat instanceof BaseError)) return galat instanceof Error ? galat.message : String(galat);
  const revert = galat.walk((g) => g instanceof ContractFunctionRevertedError);
  if (revert instanceof ContractFunctionRevertedError) return `Kontrak menolak: ${revert.data?.errorName ?? revert.reason ?? 'tanpa alasan'}`;
  return galat.shortMessage;
}

/** Mengirim satu transaksi dan mengikuti nasibnya. `selesai` dipanggil sesudah ada receipt. */
export function useKirim(chainDompet: Hex, selesai: () => void) {
  const [keadaan, kabari] = useReducer(berikutnya, { tahap: 'siap' });
  const [catatan, setCatatan] = useState('');
  const percobaan = useRef(0);

  async function kirim(nama: string, keDompet: () => Promise<Hex>) {
    const id = ++percobaan.current;
    const mulai: Kejadian = { jenis: 'kirim', id, chainDompet, chainTujuan: rantai.id, pakaiCore: false };
    kabari(mulai);
    if (berikutnya(keadaan, mulai).tahap !== 'tandaTangan') return;
    setCatatan(nama);

    let hash: Hex;
    try {
      hash = await keDompet();
    } catch (galat) {
      kabari({ jenis: 'galatDompet', id, galat });
      setCatatan(ditolakPengguna(galat) ? `${nama}: kamu menolak di dompet` : `${nama}: ${jelaskan(galat)}`);
      return;
    }
    kabari({ jenis: 'hash', id, hash });

    let diganti: 'repriced' | 'cancelled' | 'replaced' | undefined;
    for (;;) {
      try {
        const r = await publik.waitForTransactionReceipt({ hash, timeout: 60_000, onReplaced: (p) => { diganti = p.reason; } });
        kabari({ jenis: 'receipt', id, hash: r.transactionHash, status: r.status, diganti });
        selesai();
        return;
      } catch {
        // Belum ada kabar, atau RPC terputus. Keduanya bukan bukti transaksi gagal, jadi tunggu lagi.
        kabari({ jenis: 'waktuHabis', id });
        await new Promise((lanjut) => setTimeout(lanjut, 2_000));
      }
    }
  }
  return { keadaan, catatan, kirim };
}
