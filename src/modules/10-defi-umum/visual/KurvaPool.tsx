import { useId, useState } from 'react';
import { angka } from './angka';
import { BATAS_SEBELUM_TEBAK, MAKS_JUAL, POOL, swap, titikKurva } from './kurva';
import Tebak from './Tebak';
import './visual.css';

const PILIHAN = ['1.000 HYPE', '800 HYPE', '500 HYPE'];
const BENAR = 2;
const CEPAT = [100, 1000, 5000, 10_000, 20_000, 40_000];

// Jendela grafik. Sumbu HYPE tidak mulai dari 0, dan tidak punya angka di jawaban tebakan.
const X = [40_000, 80_000];
const Y = [400, 1000];
const px = (club: number) => ((club - X[0]) / (X[1] - X[0])) * 100;
const py = (hype: number) => ((Y[1] - hype) / (Y[1] - Y[0])) * 100;

export default function KurvaPool() {
  const uid = useId();
  const [jual, setJual] = useState(0);
  const [fee, setFee] = useState(false);
  const [tebakan, setTebakan] = useState<number>();
  const buka = tebakan !== undefined;
  const maks = buka ? MAKS_JUAL : BATAS_SEBELUM_TEBAK;
  const s = swap(jual, fee);
  const kurva = titikKurva(maks).map((t) => `${px(t.club)},${py(t.hype)}`).join(' ');
  const namaDampak = fee ? 'Selisih dari harga awal (termasuk fee)' : 'Dampak harga';

  return (
    <section className="v10-akar" aria-label="Kurva pool">
      <p>Pool berisi {angka(POOL.hype)} HYPE dan {angka(POOL.club)} CLUB, jadi 1 HYPE = {angka(POOL.club / POOL.hype)} CLUB. Kamu menjual CLUB dan menerima HYPE. Mengapa pesanan dua kali lebih besar tidak memberi hasil dua kali lipat?</p>

      <div className="v10-atur">
        <label htmlFor={`${uid}j`}>CLUB yang dijual: <b>{angka(jual)}</b></label>
        <input id={`${uid}j`} type="range" min={0} max={maks} step={100} value={jual} aria-valuetext={`${angka(jual)} CLUB`}
          onChange={(e) => setJual(Number(e.target.value))} />
        <div className="v10-cepat" role="group" aria-label="Pilihan cepat jumlah CLUB">
          {CEPAT.map((n) => (
            <button key={n} type="button" aria-pressed={jual === n} disabled={n > maks} onClick={() => setJual(n)}>{angka(n)}</button>
          ))}
        </div>
        {!buka && <small>Penggeser berhenti di {angka(BATAS_SEBELUM_TEBAK)} sampai kamu menebak di bawah.</small>}
        <label className="v10-cek"><input type="checkbox" checked={fee} onChange={(e) => setFee(e.target.checked)} /> Pakai fee 0,3%</label>
      </div>

      <figure className="v10-grafik" role="img"
        aria-label={`Kurva x kali y sama dengan k. Titik lama ${angka(POOL.club)} CLUB dan ${angka(POOL.hype)} HYPE. Titik baru ${angka(s.club)} CLUB dan ${angka(s.hype, 4)} HYPE.`}>
        <span className="v10-judul-y">HYPE di pool</span>
        <div className="v10-bidang">
          {[600, 800, 1000].map((y) => <span key={y} className="v10-y" style={{ top: `${py(y)}%` }}>{angka(y)}</span>)}
          {[40_000, 60_000, 80_000].map((x) => <span key={x} className="v10-x" style={{ left: `${px(x)}%` }}>{angka(x)}</span>)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline className="v10-kurva" points={kurva} />
            <line className="v10-masuk" x1={px(POOL.club)} y1={py(POOL.hype)} x2={px(s.club)} y2={py(POOL.hype)} />
            <line className="v10-keluar" x1={px(s.club)} y1={py(POOL.hype)} x2={px(s.club)} y2={py(s.hype)} />
          </svg>
          <i className="v10-titik v10-lama" style={{ left: `${px(POOL.club)}%`, top: `${py(POOL.hype)}%` }} />
          <i className="v10-titik v10-baru" style={{ left: `${px(s.club)}%`, top: `${py(s.hype)}%` }} />
        </div>
        <span className="v10-judul-x">CLUB di pool</span>
      </figure>
      <ul className="v10-legenda">
        <li><i className="v10-titik v10-lama" /> Lingkaran: pool sebelum</li>
        <li><i className="v10-titik v10-baru" /> Kotak: pool sesudah</li>
        <li><i className="v10-garis v10-g-masuk" /> Garis putus mendatar: CLUB masuk {angka(jual)}</li>
        <li><i className="v10-garis v10-g-keluar" /> Garis tebal tegak: HYPE keluar {angka(s.keluar, 4)}</li>
      </ul>

      <dl className="v10-angka">
        <div><dt>HYPE keluar</dt><dd>{angka(s.keluar, 4)}</dd></div>
        <div><dt>Harga rata-rata (CLUB per HYPE)</dt><dd>{angka(s.rataRata, 4)}</dd></div>
        <div><dt>Harga sesudahnya</dt><dd>{angka(s.hargaSesudah, 4)}</dd></div>
        <div><dt>{namaDampak}</dt><dd>{angka(s.dampak, 3)}%</dd></div>
        <div><dt>k sesudahnya</dt><dd>{angka(s.k, 0)}</dd></div>
      </dl>

      <Tebak tanya={`Tebak dulu. Kalau yang dijual ${angka(MAKS_JUAL)} CLUB, berapa HYPE yang keluar?`} pilihan={PILIHAN} terkunci={tebakan}
        onKunci={(i) => { setTebakan(i); setJual(MAKS_JUAL); }} />
      <div className="v10-kabar" role="status">
        {buka && (
          <p><b>{tebakan === BENAR ? 'Tepat.' : 'Meleset.'}</b> {angka(MAKS_JUAL)} CLUB mengeluarkan {angka(swap(MAKS_JUAL, false).keluar)} HYPE tanpa fee, bukan {angka(4 * swap(10_000, false).keluar)} (empat kali hasil {angka(10_000)} CLUB). Makin sedikit HYPE tersisa, makin mahal tiap HYPE berikutnya. Grafik sekarang menunjukkan pesanan itu.</p>
        )}
      </div>

      <aside className="v10-sederhana">
        <h3>Yang disederhanakan</h3>
        <p>Satu pool, satu pesanan, tanpa gas, dan tanpa arbitrase sesudahnya. Sumbu HYPE mulai dari {angka(Y[0])}, bukan 0. Garis kurva memakai k awal ({angka(POOL.hype * POOL.club)}). Dengan fee, k naik sedikit, terlalu kecil untuk terlihat di grafik.</p>
      </aside>
    </section>
  );
}
