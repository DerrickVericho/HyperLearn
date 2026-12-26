import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { angka } from './angka';
import { BATAS, GAS_MIN, jadwal, kirim, type Jenis } from './mempool';
import Tebak from './Tebak';
import './visual.css';

const PILIHAN = ['Detik 11', 'Detik 60', 'Ditolak'];
const BENAR = 1;
const CEPAT = [21_000, 3_000_000, 3_000_001, 5_200_000, 30_000_001];
const JEDA_ANTRE = 900; // lama transaksi terlihat di antrean sebelum mendarat
const kurangiGerak = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `awalTebak` hanya untuk tes: keadaan sesudah menebak. */
export default function DuaMempool({ awalTebak }: { awalTebak?: number }) {
  const uid = useId();
  const [tebak, setTebak] = useState(awalTebak);
  const [detik, setDetik] = useState(10);
  const [teksGas, setTeksGas] = useState('21000');
  const [flag, setFlag] = useState(false);
  const [tx, setTx] = useState<{ ke: number; mendarat: boolean }>();
  const chip = useRef<HTMLElement>(null);
  const asal = useRef<DOMRect>(undefined);
  const buka = tebak !== undefined;
  const gas = Number(teksGas);
  const sah = Number.isInteger(gas) && gas >= GAS_MIN;
  const hasil = tx && sah ? kirim(detik, gas, flag) : undefined;

  function jalankan() {
    asal.current = undefined;
    setTx((t) => ({ ke: (t?.ke ?? 0) + 1, mendarat: false }));
  }
  /** Mengubah kontrol menghapus transaksi: tidak ada yang bergerak sebelum pelajar mengirim lagi. */
  function atur<T>(set: (x: T) => void, x: T) {
    set(x);
    setTx(undefined);
  }
  function kunciTebakan(i: number) {
    setTebak(i);
    setDetik(10);
    setTeksGas('21000');
    setFlag(true);
    jalankan();
  }

  useEffect(() => {
    if (!tx || tx.mendarat || !hasil?.muat) return;
    const t = setTimeout(() => {
      asal.current = chip.current?.getBoundingClientRect();
      setTx({ ke: tx.ke, mendarat: true });
    }, kurangiGerak() ? 0 : JEDA_ANTRE);
    return () => clearTimeout(t);
  }, [tx, hasil?.muat]);

  // Transaksi meluncur dari antrean ke bloknya, supaya terlihat blok mana yang mengambilnya.
  useLayoutEffect(() => {
    const el = chip.current;
    if (!tx || !el || kurangiGerak()) return;
    const kini = el.getBoundingClientRect();
    const dari = tx.mendarat ? asal.current : undefined;
    el.animate(
      [{ transform: dari ? `translate(${dari.left - kini.left}px, ${dari.top - kini.top}px)` : 'translateY(-1rem)' }, { transform: 'none' }],
      { duration: dari ? 700 : 250, easing: 'ease-in-out' },
    );
  }, [tx]);

  const transaksi = (teks: string, gagal = false) => (
    <b key={tx!.ke} ref={chip} className={gagal ? 'v11-tx v11-tx-gagal' : 'v11-tx'}>{teks}</b>
  );
  const antrean = (jenis: Jenis) => (
    <div className="v11-antre">
      <span>Antrean {jenis}</span>
      {hasil?.jenis === jenis && !hasil.muat ? transaksi('✕ Tidak muat', true)
        : hasil?.jenis === jenis && !tx!.mendarat ? transaksi('Transaksimu')
          : <em>kosong</em>}
    </div>
  );

  return (
    <section className="v11-akar" aria-label="Dua mempool">
      <p>Blok kecil datang tiap detik, blok besar tiap menit. Masing-masing punya antrean sendiri. Waktu berjalan ke bawah.</p>

      <Tebak tanya="Tebak dulu. Deploy lewat blok besar baru selesai dan flag masih menyala. Di detik 10 kamu mengirim transfer 21.000 gas. Kapan masuk?"
        pilihan={PILIHAN} terkunci={tebak} onKunci={kunciTebakan} />
      <div className="v11-kabar" role="status">
        {buka && (
          <p><b>Tebakan: {tebak === BENAR ? 'tepat.' : 'meleset.'}</b> Masuk di detik 60. Flag melekat di akun: transaksinya antre untuk blok besar, sekecil apa pun, sampai flag dimatikan.</p>
        )}
      </div>

      <div className="v11-atur">
        <label htmlFor={`${uid}d`}>Detik kirim: <b>{detik}</b></label>
        <input id={`${uid}d`} type="range" min={0} max={59} value={detik} aria-valuetext={`detik ${detik}`}
          onChange={(e) => atur(setDetik, Number(e.target.value))} />
        <label htmlFor={`${uid}g`}>Gas limit transaksi{sah && <>: <b>{angka(gas)} gas</b></>}</label>
        <input id={`${uid}g`} type="number" inputMode="numeric" min={GAS_MIN} step={1} value={teksGas} aria-invalid={!sah}
          aria-describedby={sah ? undefined : `${uid}e`} onChange={(e) => atur(setTeksGas, e.target.value)} />
        {!sah && <p id={`${uid}e`} className="v11-galat">Isi bilangan bulat, paling kecil {angka(GAS_MIN)} gas.</p>}
        <div className="v11-cepat" role="group" aria-label="Pilihan cepat gas limit">
          {CEPAT.map((n) => <button key={n} type="button" aria-pressed={gas === n} onClick={() => atur(setTeksGas, String(n))}>{angka(n)}</button>)}
        </div>
        <label className="v11-cek">
          <input type="checkbox" role="switch" checked={flag} disabled={!buka} onChange={(e) => atur(setFlag, e.target.checked)} />
          Flag blok besar: <b>{flag ? 'menyala' : 'mati'}</b>
        </label>
        {!buka && <small>Sakelar flag terbuka sesudah kamu menebak.</small>}
        <button type="button" className="v11-kirim" aria-disabled={!sah} onClick={() => sah && jalankan()}>Kirim transaksi</button>
      </div>

      <div className="v11-hasil" role="status">
        {hasil?.muat && (
          <p>Masuk di <b>detik {hasil.masuk}</b>, menunggu <b>{hasil.menunggu} detik</b>, di <b>blok {hasil.blok}</b> (blok {hasil.jenis}).</p>
        )}
        {hasil && !hasil.muat && (
          <p><b>Tidak muat.</b> Gas limit {angka(gas)} melebihi batas blok {hasil.jenis}, {angka(hasil.batas)} gas.</p>
        )}
      </div>

      <div className="v11-jalur">
        <span />
        <h3>Blok kecil<small>tiap 1 detik, {angka(BATAS.kecil)} gas</small></h3>
        <h3>Blok besar<small>tiap 1 menit, {angka(BATAS.besar)} gas</small></h3>
        <span />
        {antrean('kecil')}
        {antrean('besar')}
        {jadwal(detik).map((b) => {
          const lewat = b.detik === detik;
          const kembar = b.detik % 60 === 0;
          const isi = hasil?.muat && tx!.mendarat && hasil.blok === b.nomor;
          return (
            <Fragment key={b.nomor}>
              {b.lompat > 0 && <p className="v11-lompat">⋮ {b.lompat} blok kecil lain lewat</p>}
              <div className="v11-waktu">
                <b>detik {b.detik}</b>
                {kembar && <span>{b.jenis === 'kecil' ? '1. kecil dulu' : '2. lalu besar'}</span>}
                {lewat && (!kembar || b.jenis === 'kecil') && <span>kamu kirim</span>}
              </div>
              <div className={`v11-blok v11-${b.jenis}${lewat ? ' v11-lewat' : ''}`}>
                <span>Blok {b.nomor}</span>
                {lewat && <span>sudah lewat</span>}
                {isi && transaksi('Transaksimu')}
              </div>
            </Fragment>
          );
        })}
      </div>

      <aside className="v11-sederhana">
        <h3>Yang disederhanakan</h3>
        <p>Nomor blok hanya contoh. Blok lain kosong, tanpa jeda RPC, hanya satu transaksi, dan tanpa urusan nonce. “Tidak muat” berarti tidak ada blok di antreannya yang bisa menampungnya. Jawaban RPC untuk transaksi seperti itu belum diuji.</p>
      </aside>
    </section>
  );
}
