import { useId, useState } from 'react';
import { angka } from './angka';
import { dariPosisi, kePosisi, LANGKAH, MAKS, MODAL, posisiLp, SETOR } from './lp';
import Tebak from './Tebak';
import './visual.css';

const PILIHAN = ['LP lebih kaya', 'Sama saja', 'LP lebih miskin'];
const BENAR = 2;
const CEPAT = [0.25, 0.5, 0.8, 1, 1.25, 1.5, 2, 3, 4, 5];

export default function LpVsSimpan() {
  const uid = useId();
  const [m, setM] = useState(1);
  const [tebakan, setTebakan] = useState<number>();
  const buka = tebakan !== undefined;
  const p = posisiLp(m);
  // Skala batang tetap selama digeser, supaya panjangnya bisa dibandingkan.
  const puncak = posisiLp(MAKS);
  const maksHype = posisiLp(0.25).hype;
  const batang = (nama: string, nilai: number, maks: number, teks: string, jenis = '') => (
    <div className="v10-batang">
      <span>{nama}</span> <b>{teks}</b>
      <div aria-hidden="true"><i className={jenis} style={{ width: `${(nilai / maks) * 100}%` }} /></div>
    </div>
  );

  return (
    <section className="v10-akar" aria-label="LP dibanding menyimpan">
      <p>Kamu satu-satunya penyedia likuiditas (LP). Setoran awal {angka(SETOR.hype)} HYPE dan {angka(SETOR.usdc)} USDC di harga {SETOR.harga}, modal {angka(MODAL)} USDC, tanpa fee. Pembandingnya orang yang hanya menyimpan koin yang sama.</p>

      <Tebak tanya="Tebak dulu. Harga HYPE naik dua kali. Dibanding orang yang hanya menyimpan, bagaimana LP?" pilihan={PILIHAN} terkunci={tebakan}
        onKunci={(i) => { setTebakan(i); setM(2); }} />
      <div className="v10-kabar" role="status">
        {buka && (
          <p><b>{tebakan === BENAR ? 'Tepat.' : 'Meleset.'}</b> Di 2x, LP lebih miskin {angka(-posisiLp(2).selisih, 3)}% daripada yang menyimpan, walaupun keduanya untung dibanding modal {angka(MODAL)}.</p>
        )}
      </div>

      <div className="v10-atur">
        <label htmlFor={`${uid}m`}>Perubahan harga: <b>{angka(m)}x</b> (1 HYPE = {angka(p.harga)} USDC)</label>
        <input id={`${uid}m`} type="range" min={0} max={LANGKAH} step={1} value={kePosisi(m)} disabled={!buka}
          aria-valuetext={`${angka(m)} kali, harga ${angka(p.harga)}`} onChange={(e) => setM(dariPosisi(Number(e.target.value)))} />
        {buka ? (
          <div className="v10-cepat" role="group" aria-label="Pilihan cepat perubahan harga">
            {CEPAT.map((n) => <button key={n} type="button" aria-pressed={m === n} onClick={() => setM(n)}>{angka(n)}x</button>)}
          </div>
        ) : <small>Penggeser terbuka sesudah kamu menebak.</small>}
      </div>

      <h3>Nilai dalam USDC</h3>
      {batang('Posisi LP', p.lp, puncak.simpan, angka(p.lp))}
      {batang('Kalau disimpan', p.simpan, puncak.simpan, angka(p.simpan), 'v10-arsir')}
      {buka && (
        <dl className="v10-angka">
          <div><dt>LP dibanding disimpan</dt><dd>{angka(p.selisih, 3)}%</dd></div>
          <div><dt>Fee yang dibutuhkan supaya impas</dt><dd>{angka(p.feeImpas)} USDC</dd></div>
        </dl>
      )}

      <h3>Isi posisi LP</h3>
      {batang('HYPE', p.hype, maksHype, angka(p.hype))}
      {batang('USDC', p.usdc, puncak.usdc, angka(p.usdc))}

      <aside className="v10-sederhana">
        <h3>Yang disederhanakan</h3>
        <p>Tanpa fee, dan harga pool selalu sama dengan harga pasar.{buka && ' Di dunia nyata yang menyamakannya adalah pelaku arbitrase, dan untung mereka datang dari LP.'}</p>
      </aside>
    </section>
  );
}
