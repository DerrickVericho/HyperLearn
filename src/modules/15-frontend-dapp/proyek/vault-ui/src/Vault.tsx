import { useEffect, useState } from 'react';
import { formatUnits } from 'viem';
import type { Address, Hex } from 'viem';
import type { Dompet } from './dompet-latihan';
import { TOKEN, VAULT, publik, tokenAbi, vaultAbi } from './rantai';
import { Setor } from './Setor';
import { bolehKirim } from './status';
import type { Keadaan } from './status';
import { useKirim } from './useKirim';

export type Data = { desimal: number; saldo: bigint; allowance: bigint; share: bigint; nilai: bigint };

async function bacaData(akun: Address): Promise<Data> {
  const [desimal, saldo, allowance, share] = await Promise.all([
    publik.readContract({ address: TOKEN, abi: tokenAbi, functionName: 'decimals' }),
    publik.readContract({ address: TOKEN, abi: tokenAbi, functionName: 'balanceOf', args: [akun] }),
    publik.readContract({ address: TOKEN, abi: tokenAbi, functionName: 'allowance', args: [akun, VAULT] }),
    publik.readContract({ address: VAULT, abi: vaultAbi, functionName: 'balanceOf', args: [akun] }),
  ]);
  const nilai = await publik.readContract({ address: VAULT, abi: vaultAbi, functionName: 'previewRedeem', args: [share] });
  return { desimal, saldo, allowance, share, nilai };
}

const TULISAN: Record<Keadaan['tahap'], string> = {
  siap: '',
  salahJaringan: 'Dompet ada di jaringan lain. Pindahkan dulu.',
  tandaTangan: 'Periksa dan setujui di dompet.',
  terkirim: 'Terkirim. Menunggu masuk blok.',
  menungguCore: 'Transaksi masuk blok. Menunggu hasil di HyperCore.',
  berhasil: 'Berhasil.',
  gagal: 'Gagal.',
};
const ALASAN = {
  dompet: 'Transaksi tidak terkirim.',
  revert: 'Kontrak membatalkannya. Dana tidak berpindah, biaya gas tetap terpakai.',
  dibatalkan: 'Kamu membatalkannya dari dompet.',
  digantikan: 'Dompet menggantinya dengan transaksi lain.',
  core: 'Transaksi EVM berhasil, tetapi aksi di HyperCore gagal.',
};

export function Vault({ dompet, akun, chainDompet }: { dompet: Dompet; akun: Address; chainDompet: Hex }) {
  const [data, setData] = useState<Data & { versi: number }>();
  const [galatBaca, setGalatBaca] = useState('');
  const [versi, setVersi] = useState(0);
  const { keadaan, catatan, kirim } = useKirim(chainDompet, () => setVersi((v) => v + 1));
  // Angka dari sebelum transaksi terakhir tidak boleh dipakai untuk menentukan langkah.
  const segar = data?.versi === versi;

  useEffect(() => {
    let batal = false;
    bacaData(akun).then(
      (d) => { if (!batal) { setData({ ...d, versi }); setGalatBaca(''); } },
      (g) => { if (!batal) setGalatBaca((g as Error).message); },
    );
    return () => { batal = true; };
  }, [akun, versi]);

  return (
    <section>
      {galatBaca && <p role="alert">Tidak bisa membaca rantai: {galatBaca}</p>}
      {!data ? <p>Memuat saldo...</p> : (
        <>
          <p>Saldo: {formatUnits(data.saldo, data.desimal)} pUSD</p>
          <p>Di vault: {formatUnits(data.share, data.desimal)} share, senilai {formatUnits(data.nilai, data.desimal)} pUSD</p>
          <Setor dompet={dompet} akun={akun} data={data} siap={segar && bolehKirim(keadaan)} kirim={kirim} />
        </>
      )}
      <p role="status">
        {catatan && `${catatan}. `}{TULISAN[keadaan.tahap]}
        {keadaan.tahap === 'gagal' && ` ${ALASAN[keadaan.alasan]}`}
        {keadaan.tahap === 'terkirim' && keadaan.lama && ' Lebih lama dari biasanya. Ini belum berarti gagal, jangan kirim ulang.'}
      </p>
      {'hash' in keadaan && keadaan.hash && <p>Hash: <code>{keadaan.hash}</code></p>}
    </section>
  );
}
