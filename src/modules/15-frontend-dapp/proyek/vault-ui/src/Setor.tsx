import { useEffect, useState } from 'react';
import { createWalletClient, custom, formatUnits } from 'viem';
import type { Address, Hex } from 'viem';
import type { Dompet } from './dompet-latihan';
import { TOKEN, VAULT, publik, rantai, tokenAbi, vaultAbi } from './rantai';
import { langkahBerikut } from './setoran';
import type { Penawaran } from './setoran';
import type { Data } from './Vault';

const SEBAB = {
  jumlah: 'Tulis angka lebih dari 0, misalnya 12 atau 12.5, paling banyak 6 angka di belakang titik.',
  saldo: 'Saldo pUSD tidak cukup.',
  terlaluKecil: 'Jumlahnya terlalu kecil untuk mendapat share.',
};

export function Setor({ dompet, akun, data, siap, kirim }: {
  dompet: Dompet; akun: Address; data: Data; siap: boolean;
  kirim: (nama: string, keDompet: () => Promise<Hex>) => Promise<void>;
}) {
  const [teks, setTeks] = useState('1000');
  const [penawaran, setPenawaran] = useState<Penawaran>();
  const [pesan, setPesan] = useState('');
  const [sekarang, setSekarang] = useState(() => Date.now());

  useEffect(() => {
    const jam = setInterval(() => setSekarang(Date.now()), 1_000);
    return () => clearInterval(jam);
  }, []);

  const masukan = { teks, desimal: data.desimal, saldo: data.saldo, allowance: data.allowance, penawaran, toleransiBps: 50n };
  const langkah = langkahBerikut({ ...masukan, sekarang });
  const pusd = (n: bigint) => `${formatUnits(n, data.desimal)} pUSD`;

  async function tekan() {
    const l = langkahBerikut({ ...masukan, sekarang: Date.now() });
    const klien = createWalletClient({ account: akun, chain: rantai, transport: custom(dompet) });
    if (l.jenis === 'tanyaHarga') {
      try {
        const share = await publik.readContract({ address: VAULT, abi: vaultAbi, functionName: 'previewDeposit', args: [l.aset] });
        setPenawaran({ aset: l.aset, share, waktu: Date.now() });
        setSekarang(Date.now());
        setPesan('');
      } catch (galat) {
        setPesan((galat as Error).message);
      }
    }
    if (l.jenis === 'izin') {
      await kirim(`Izin ${pusd(l.jumlah)}`, () =>
        klien.writeContract({ address: TOKEN, abi: tokenAbi, functionName: 'approve', args: [VAULT, l.jumlah] }));
    }
    if (l.jenis === 'setor') {
      await kirim(`Setor ${pusd(l.aset)}`, async () => {
        const { request } = await publik.simulateContract({
          account: akun, address: VAULT, abi: vaultAbi, functionName: 'depositWithMin', args: [l.aset, akun, l.minShare],
        });
        return klien.writeContract(request);
      });
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void tekan(); }}>
      <label>Jumlah pUSD <input value={teks} onChange={(e) => setTeks(e.target.value)} inputMode="decimal" autoComplete="off" /></label>{' '}
      <button disabled={!siap || langkah.jenis === 'perbaiki'}>
        {langkah.jenis === 'perbaiki' && 'Setor'}
        {langkah.jenis === 'izin' && `1. Izinkan ${pusd(langkah.jumlah)}`}
        {langkah.jenis === 'tanyaHarga' && `2. Lihat hasil untuk ${pusd(langkah.aset)}`}
        {langkah.jenis === 'setor' && `3. Setor ${pusd(langkah.aset)}`}
      </button>
      {langkah.jenis === 'perbaiki' && <p>{SEBAB[langkah.sebab]}</p>}
      {langkah.jenis === 'setor' && penawaran && (
        <p>Perkiraan {formatUnits(penawaran.share, data.desimal)} share. Paling sedikit {formatUnits(langkah.minShare, data.desimal)} share, atau transaksi dibatalkan.</p>
      )}
      <p role="alert">{pesan}</p>
    </form>
  );
}
