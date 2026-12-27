import { useEffect, useState } from 'react';
import { numberToHex } from 'viem';
import type { Address, Hex } from 'viem';
import { dompetLatihan } from './dompet-latihan';
import type { Dompet } from './dompet-latihan';
import { rantai } from './rantai';
import { Vault } from './Vault';

export function App() {
  const [dompet, setDompet] = useState<Dompet>();
  const [akun, setAkun] = useState<Address>();
  const [chainDompet, setChainDompet] = useState<Hex>('0x0');
  const [pesan, setPesan] = useState('');
  const dompetBrowser = (window as { ethereum?: Dompet }).ethereum;

  useEffect(() => {
    if (!dompet) return;
    dompet.on('chainChanged', setChainDompet);
    return () => dompet.removeListener('chainChanged', setChainDompet);
  }, [dompet]);

  async function sambung(d: Dompet) {
    try {
      const [alamat] = await d.request({ method: 'eth_requestAccounts' });
      setChainDompet(await d.request({ method: 'eth_chainId' }));
      setAkun(alamat);
      setDompet(d);
      setPesan('');
    } catch (galat) {
      setPesan((galat as Error).message);
    }
  }
  async function pindah() {
    try {
      await dompet!.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: numberToHex(rantai.id) }] });
      setPesan('');
    } catch (galat) {
      setPesan((galat as Error).message);
    }
  }

  return (
    <main>
      <h1>Vault latihan</h1>
      {!dompet && <button onClick={() => sambung(dompetLatihan)}>Sambungkan dompet latihan</button>}
      {!dompet && dompetBrowser && <button onClick={() => sambung(dompetBrowser)}>Sambungkan dompet browser</button>}
      {akun && <p>Akun: <code>{akun}</code></p>}
      {dompet && Number(chainDompet) !== rantai.id && (
        <p>Dompet ada di chain {Number(chainDompet)}. <button onClick={pindah}>Pindah ke chain {rantai.id}</button></p>
      )}
      <p role="alert">{pesan}</p>
      {dompet && akun && <Vault dompet={dompet} akun={akun} chainDompet={chainDompet} />}
    </main>
  );
}
