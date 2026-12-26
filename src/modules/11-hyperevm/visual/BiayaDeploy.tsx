import { useId, useState } from 'react';
import { angka } from './angka';
import { BATAS_BESAR, BATAS_KECIL, perkiraan, RESI, RUNTIME_MAKS, RUNTIME_MIN } from './biaya';
import Tebak from './Tebak';
import './visual.css';

const PILIHAN = ['Ya, masuk', 'Tidak masuk'];
const BENAR = 1;
const CEPAT = [10_448, 10_449, 12_000, 13_667, 13_668, RUNTIME_MAKS];
const SKALA = 7_000_000; // gas selebar batang penuh
const BAGIAN = [
  ['dasar', 'Dasar transaksi'],
  ['create', 'CREATE'],
  ['calldata', 'Calldata'],
  ['kata', 'Kata initcode'],
  ['simpan', 'Menyimpan runtime'],
  ['konstruktor', 'Constructor'],
] as const;
const lebar = (x: number) => `${(x / SKALA) * 100}%`;
const garis = <u style={{ left: lebar(BATAS_KECIL) }} />;

/** `awalTebak` hanya untuk tes: keadaan sesudah menebak. */
export default function BiayaDeploy({ awalTebak }: { awalTebak?: number }) {
  const uid = useId();
  const [tebak, setTebak] = useState(awalTebak);
  const [runtime, setRuntime] = useState(12_000);
  const [resi, setResi] = useState(false);
  const buka = tebak !== undefined;
  const d = resi ? RESI : perkiraan(runtime);
  const muat = d.limit <= BATAS_KECIL;

  function pilih(n: number) {
    setRuntime(n);
    setResi(false);
  }

  return (
    <section className="v11-akar" aria-label="Biaya deploy">
      <p>Gas untuk menaruh kontrak di chain, menurut ukuran runtime (kode yang disimpan). Garis putus pada batang adalah batas blok kecil, {angka(BATAS_KECIL)} gas.</p>

      <Tebak tanya="Tebak dulu. Kontrak 12.000 byte dikirim dengan forge script bawaan. Masuk blok kecil?"
        pilihan={PILIHAN} terkunci={tebak} onKunci={setTebak} />
      <div className="v11-kabar" role="status">
        {buka && (
          <p><b>Tebakan: {tebak === BENAR ? 'tepat.' : 'meleset.'}</b> Tidak masuk. Gas terpakainya {angka(perkiraan(12_000).total)}, tetapi forge script memasang gas limit 130% dari itu, {angka(perkiraan(12_000).limit)}. Blok melihat gas limit.</p>
        )}
      </div>

      <div className="v11-atur">
        <label htmlFor={`${uid}r`}>Ukuran runtime: <b>{angka(d.runtime)} byte</b></label>
        <input id={`${uid}r`} type="range" min={RUNTIME_MIN} max={RUNTIME_MAKS} step={1} value={d.runtime} disabled={!buka}
          aria-valuetext={`${angka(d.runtime)} byte`} onChange={(e) => pilih(Number(e.target.value))} />
        {buka ? (
          <div className="v11-cepat" role="group" aria-label="Contoh ukuran runtime">
            {CEPAT.map((n) => <button key={n} type="button" aria-pressed={!resi && runtime === n} onClick={() => pilih(n)}>{angka(n)}</button>)}
            <button type="button" aria-pressed={resi} onClick={() => setResi(true)}>Resi deploy asli</button>
          </div>
        ) : <small>Penggeser dan contoh terbuka sesudah kamu menebak.</small>}
        <small>{resi ? 'Resi asli dari mainnet' : 'Perkiraan model'}: initcode {angka(d.initcode)} byte, {angka(d.nol)} di antaranya byte nol.</small>
      </div>

      <div className="v11-batang">
        <p>Gas terpakai, yang dibayar: <b>{angka(d.total)}</b></p>
        <div aria-hidden="true">
          {BAGIAN.map(([k]) => <i key={k} className={`v11-b-${k}`} style={{ width: lebar(d.bagian[k]) }} />)}
          {garis}
        </div>
      </div>
      {buka && (
        <div className="v11-batang">
          <p>Gas limit, yang dibandingkan dengan batas blok: <b>{angka(d.limit)}</b> {resi ? '(dari resi, tanpa pengali)' : '(terpakai x 1,3)'}</p>
          <div aria-hidden="true">
            <i className="v11-b-limit" style={{ width: lebar(d.limit) }} />
            {garis}
          </div>
        </div>
      )}
      <div className="v11-hasil" role="status">
        {buka && (
          <p>
            <b>{muat ? '✓ Muat di blok kecil.' : '✕ Tidak muat di blok kecil.'}</b> Gas limit {angka(d.limit)} {muat ? 'tidak melebihi' : 'melebihi'} {angka(BATAS_KECIL)}.
            {!muat && ` Blok besar (${angka(BATAS_BESAR)}) masih menampungnya.`}
          </p>
        )}
      </div>

      <table className="v11-rincian">
        <caption>Rincian gas terpakai</caption>
        <thead><tr><th scope="col">Bagian</th><th scope="col">Gas</th><th scope="col">Porsi</th></tr></thead>
        <tbody>
          {BAGIAN.map(([k, nama]) => (
            <tr key={k}>
              <th scope="row"><i className={`v11-b-${k}`} aria-hidden="true" />{nama}</th>
              <td>{angka(d.bagian[k])}</td>
              <td>{d.bagian[k] * 1000 < d.total ? '<0,1' : angka((d.bagian[k] / d.total) * 100, 1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>

      <aside className="v11-sederhana">
        <h3>Yang disederhanakan</h3>
        <p>Isi byte dan constructor dibuat seragam, dan deploy dilakukan langsung, bukan lewat pabrik CREATE2. Angkanya perkiraan. Kontrak sungguhan dihitung dengan forge build --sizes dan perkiraan gas.</p>
      </aside>
    </section>
  );
}
