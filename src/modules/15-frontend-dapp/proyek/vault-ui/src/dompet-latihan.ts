// Dompet tiruan untuk anvil. Bentuknya sama dengan dompet asli (EIP-1193), tetapi tidak menyimpan kunci:
// yang menandatangani adalah anvil. JANGAN dipakai untuk jaringan lain.
import { decodeFunctionData, formatEther, numberToHex } from 'viem';
import type { Address, Hex } from 'viem';
import { publik, rantai, tokenAbi, vaultAbi } from './rantai';

export type Dompet = {
  request(p: { method: string; params?: any }): Promise<any>;
  on(nama: string, f: (isi: any) => void): void;
  removeListener(nama: string, f: (isi: any) => void): void;
};

const AKUN: Address[] = ['0x70997970C51812dc3A010C7d01b50e0d17dc79C8', '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC'];
const CHAIN_ANVIL = numberToHex(rantai.id);
let akun = AKUN[0];
let tersambung = false;
let chain: Hex = '0x1'; // sengaja mulai di jaringan yang salah
const pendengar = new Map<string, Set<(isi: any) => void>>();
const siarkan = (nama: string, isi: unknown) => pendengar.get(nama)?.forEach((f) => f(isi));
const galat = (code: number, pesan: string) => Object.assign(new Error(pesan), { code });

/** Jendela konfirmasi. Selalu textContent, bukan innerHTML, karena isinya datang dari halaman. */
function tanya(judul: string, isi: string): Promise<void> {
  return new Promise((setuju, tolak) => {
    const jendela = document.createElement('dialog');
    const kepala = document.createElement('h2');
    kepala.textContent = `Dompet latihan: ${judul}`;
    const badan = document.createElement('pre');
    badan.textContent = isi;
    const tombol = document.createElement('form');
    tombol.method = 'dialog';
    for (const teks of ['Tolak', 'Setujui']) {
      const b = document.createElement('button');
      b.value = b.textContent = teks;
      tombol.append(b);
    }
    jendela.append(kepala, badan, tombol);
    jendela.onclose = () => {
      jendela.remove();
      if (jendela.returnValue === 'Setujui') setuju();
      else tolak(galat(4001, 'Pengguna menolak'));
    };
    document.body.append(jendela);
    jendela.showModal();
  });
}

/** Calldata menjadi teks yang bisa dibaca. Kalau fungsinya tidak dikenal, katakan begitu. */
function bacakan(data: Hex): string {
  try {
    const { functionName, args } = decodeFunctionData({ abi: [...tokenAbi, ...vaultAbi], data });
    return `${functionName}(${args?.join(', ') ?? ''})`;
  } catch {
    return `FUNGSI TIDAK DIKENAL\n${data}`;
  }
}

export const dompetLatihan: Dompet & { gantiAkun(): void; putus(): void } = {
  async request({ method, params }) {
    switch (method) {
      case 'eth_chainId':
        return chain;
      case 'eth_accounts':
        return tersambung ? [akun] : [];
      case 'eth_requestAccounts':
        if (!tersambung) await tanya('sambungkan situs ini?', `Situs: ${location.origin}\nAkun: ${akun}`);
        tersambung = true;
        return [akun];
      case 'wallet_switchEthereumChain':
        if (params[0].chainId !== CHAIN_ANVIL) throw galat(4902, 'Jaringan ini belum ada di dompet');
        await tanya('pindah jaringan?', `Ke chain ${rantai.id} (anvil)`);
        chain = CHAIN_ANVIL;
        siarkan('chainChanged', chain);
        return null;
      case 'eth_sendTransaction': {
        const { to, data = '0x', value = '0x0' } = params[0];
        if (!tersambung) throw galat(4100, 'Situs belum disambungkan');
        if (chain !== CHAIN_ANVIL) throw galat(4901, 'Dompet sedang di jaringan lain');
        await tanya('kirim transaksi?', `Dari: ${akun}\nKe: ${to}\nHYPE: ${formatEther(BigInt(value))}\nPanggilan: ${bacakan(data)}`);
        // Batas gas tetap, supaya transaksi yang akan revert tetap terkirim dan bisa dipelajari.
        return publik.request({ method, params: [{ from: akun, to, data, value, gas: '0xf4240' }] } as any);
      }
      case 'eth_signTypedData_v4': {
        if (!tersambung) throw galat(4100, 'Situs belum disambungkan');
        const { domain, message } = JSON.parse(params[1]);
        await tanya('tanda tangani pesan?', JSON.stringify({ domain, message }, null, 2));
        return publik.request({ method, params: [akun, params[1]] } as any);
      }
      default:
        throw galat(4200, `Dompet latihan tidak mengenal ${method}`);
    }
  },
  on(nama, f) {
    if (!pendengar.has(nama)) pendengar.set(nama, new Set());
    pendengar.get(nama)!.add(f);
  },
  removeListener(nama, f) {
    pendengar.get(nama)?.delete(f);
  },
  /** Dipanggil dari konsol browser: dompetLatihan.gantiAkun() */
  gantiAkun() {
    akun = akun === AKUN[0] ? AKUN[1] : AKUN[0];
    if (tersambung) siarkan('accountsChanged', [akun]);
  },
  /** Pengguna memutus situs dari dompetnya: dompetLatihan.putus() */
  putus() {
    tersambung = false;
    siarkan('accountsChanged', []);
  },
};
Object.assign(window, { dompetLatihan });
