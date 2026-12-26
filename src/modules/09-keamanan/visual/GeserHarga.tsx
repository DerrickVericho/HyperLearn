import { useId, useState } from 'react';
import { angka, bacaAngka, geser, HARGA_TERPASANG, MODAL, TANPA_SERANGAN, type Atur, type Sumber } from './harga';
import { usePutar } from './putar';
import './visual.css';

const AKHIR = 3;
const kunciDari = (a: Atur) => `${a.jual}-${a.besar}-${a.sumber}`;
const namaSumber: Record<Sumber, string> = { toko: 'stok toko', terpasang: `harga terpasang ${HARGA_TERPASANG}` };

function Batang({ nama, nilai, teks, maks, awal }: { nama: string; nilai: number; teks: string; maks: number; awal: number }) {
  return (
    <div className="gh-batang">
      <span>{nama}</span> <b>{teks}</b>
      {/* Angkanya sudah tertulis di atas, batang hanya menunjukkan geserannya. Garis tegak = nilai awal. */}
      <div aria-hidden="true"><i style={{ width: `${(nilai / maks) * 100}%` }} /><u style={{ left: `${(awal / maks) * 100}%` }} /></div>
    </div>
  );
}

export default function GeserHarga() {
  const uid = useId();
  const [atur, setAtur] = useState<Atur>({ jual: 10_000, besar: 1, sumber: 'toko' });
  const [teks, setTeks] = useState('');
  const [ditolak, setDitolak] = useState(false);
  /** Susunan yang sudah dijalankan, dengan tebakannya. */
  const [riwayat, setRiwayat] = useState<{ atur: Atur; tebakan: number }[]>([]);
  const { langkah, berputar, ke, putar } = usePutar(AKHIR, 900);

  const h = geser(atur);
  const lama = riwayat.find((r) => kunciDari(r.atur) === kunciDari(atur));
  const tebakan = lama?.tebakan ?? bacaAngka(teks);

  function ubah(baru: Partial<Atur>) {
    setAtur({ ...atur, ...baru });
    setTeks('');
    setDitolak(false);
    ke(0);
  }
  function jalan(aksi: () => void) {
    if (tebakan === undefined) return setDitolak(true);
    setDitolak(false);
    if (!lama) setRiwayat([...riwayat, { atur, tebakan }]);
    aksi();
  }

  // Keadaan toko menurut langkah: sesudah dijual, lalu kembali sesudah CLUB dibeli lagi.
  const toko = langkah === 1 || langkah === 2 ? h.sesudah : h.awal;
  const harga = toko.club / toko.hype;
  const club = langkah >= 2 ? h.dariMeja : 0;
  const kabar = [
    'Penyerang punya CLUB untuk dijual dan 100 HYPE untuk dibelanjakan di meja. Toko belum disentuh.',
    `1. Menjual ${angka(atur.jual)} CLUB ke toko, menerima ${angka(h.diterima)} HYPE. Stok toko bergeser, harganya menjadi ${angka(h.hargaToko, 3)}.`,
    `2. Membeli dari meja dengan ${MODAL} HYPE. Meja memakai ${namaSumber[atur.sumber]}, jadi memberi ${angka(h.dariMeja)} CLUB.`,
    `3. Membeli kembali ${angka(atur.jual)} CLUB dari toko dengan ${angka(h.diterima)} HYPE yang tadi. Harga toko kembali ${HARGA_TERPASANG}.`,
  ][langkah];
  const selesai = langkah === AKHIR && tebakan !== undefined;
  const hasil = selesai
    ? `Untung ${angka(h.untung)} CLUB: ${angka(h.dariMeja)} dikurangi ${angka(TANPA_SERANGAN)} tanpa serangan. Tebakanmu ${angka(tebakan, 3)}, ${Math.abs(tebakan - h.untung) < 0.5 ? 'tepat' : 'meleset'}.`
    : '';

  // Kesimpulan baru muncul sesudah pelajar menjalankan sendiri buktinya.
  const jalanToko = riwayat.filter((r) => r.atur.sumber === 'toko' && r.atur.jual > 0);
  const dariBesar = jalanToko.some((r) => r.atur.besar === 10 && jalanToko.some((s) => s.atur.besar === 1 && s.atur.jual === r.atur.jual));
  const dariSumber = riwayat.some((r) => r.atur.sumber === 'terpasang' && r.atur.jual > 0 && jalanToko.some((s) => s.atur.jual === r.atur.jual));

  return (
    <section className="v9-akar" aria-label="Geser harga">
      <p>Meja (<code>Desk</code>) menjual CLUB seharga harga stok toko. Toko awal 1.000 HYPE dan 40.000 CLUB, jadi 1 HYPE = {HARGA_TERPASANG} CLUB. Tanpa serangan, {MODAL} HYPE membeli {angka(TANPA_SERANGAN)} CLUB.</p>

      <div className="gh-isi">
        <div className="gh-kiri">
          <div className="gh-atur">
            <label htmlFor={`${uid}j`}>CLUB yang dijual ke toko lebih dulu: <b>{angka(atur.jual)}</b></label>
            <input id={`${uid}j`} type="range" min={0} max={40_000} step={5000} value={atur.jual} aria-valuetext={`${angka(atur.jual)} CLUB`}
              onChange={(e) => ubah({ jual: Number(e.target.value) })} />
          </div>
          <fieldset className="v9-pilih">
            <legend>Ukuran toko</legend>
            {([1, 10] as const).map((besar) => (
              <label key={besar}><input type="radio" name={`${uid}b`} checked={atur.besar === besar} onChange={() => ubah({ besar })} /> {besar} kali</label>
            ))}
          </fieldset>
          <fieldset className="v9-pilih">
            <legend>Sumber harga meja</legend>
            {(['toko', 'terpasang'] as const).map((sumber) => (
              <label key={sumber}><input type="radio" name={`${uid}s`} checked={atur.sumber === sumber} onChange={() => ubah({ sumber })} /> {namaSumber[sumber]}</label>
            ))}
          </fieldset>
          <div className={`v9-tebak ${ditolak ? 'v9-kurang' : ''}`}>
            <label htmlFor={`${uid}t`}>Tebak dulu. Berapa CLUB untungnya dibanding tanpa serangan?</label>
            <input id={`${uid}t`} type="text" inputMode="decimal" autoComplete="off" value={lama ? angka(lama.tebakan, 3) : teks} readOnly={!!lama}
              aria-invalid={ditolak} aria-describedby={`${uid}c`} onChange={(e) => { setTeks(e.target.value); setDitolak(false); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !lama) jalan(putar); }} />
            <small id={`${uid}c`} className={ditolak ? 'v9-merah' : ''}>
              {lama ? 'Susunan ini sudah dijalankan.' : ditolak ? 'Isi tebakanmu dulu. Angka 0 atau lebih, desimal pakai koma.' : 'Desimal pakai koma.'}
            </small>
          </div>
          <div className="v9-tombol">
            <button className="v9-utama" aria-disabled={tebakan === undefined} onClick={() => jalan(() => { if (langkah === AKHIR) ke(0); else putar(); })}>
              {berputar ? 'Jeda' : langkah === AKHIR ? 'Kembali ke awal' : 'Jalankan'}
            </button>
            <button aria-disabled={tebakan === undefined || langkah === AKHIR} onClick={() => jalan(() => { if (langkah < AKHIR) ke(langkah + 1); })}>Maju satu langkah</button>
          </div>
        </div>

        <div className="gh-kanan">
          <div className={`v9-kabar ${selesai ? 'v9-selesai-garis' : ''}`}>
            <p>{kabar}</p>
            {hasil && <p><b>{hasil}</b></p>}
          </div>
          <p className="v9-sr" role="status">{berputar ? '' : `${kabar} ${hasil}`}</p>
          <h3>Toko</h3>
          <Batang nama="Stok HYPE" nilai={toko.hype} awal={h.awal.hype} maks={2 * h.awal.hype} teks={angka(toko.hype)} />
          <Batang nama="Stok CLUB" nilai={toko.club} awal={h.awal.club} maks={2 * h.awal.club} teks={angka(toko.club)} />
          <Batang nama="Harga toko (CLUB per HYPE)" nilai={harga} awal={HARGA_TERPASANG} maks={160} teks={angka(harga, 3)} />
          <h3>CLUB dari meja untuk {MODAL} HYPE</h3>
          <Batang nama={`Diterima, garis = ${angka(TANPA_SERANGAN)}`} nilai={club} awal={TANPA_SERANGAN} maks={16_000} teks={langkah >= 2 ? angka(club) : 'belum membeli'} />
        </div>
      </div>

      <table className="v9-tabel gh-riwayat">
        <caption>Yang sudah kamu jalankan</caption>
        <thead><tr><th scope="col">Dijual</th><th scope="col">Toko</th><th scope="col">Sumber harga</th><th scope="col">Untung</th><th scope="col">Tebakan</th></tr></thead>
        <tbody>
          {riwayat.map((r) => {
            const selesaiBaris = kunciDari(r.atur) !== kunciDari(atur) || langkah === AKHIR;
            return (
              <tr key={kunciDari(r.atur)}>
                <td>{angka(r.atur.jual)}</td><td>{r.atur.besar} kali</td><td>{namaSumber[r.atur.sumber]}</td>
                <td>{selesaiBaris ? angka(geser(r.atur).untung) : '...'}</td><td>{angka(r.tebakan, 3)}</td>
              </tr>
            );
          })}
          {!riwayat.length && <tr><td colSpan={5}>Belum ada. Coba angka jual yang sama pada susunan berbeda.</td></tr>}
        </tbody>
      </table>
      {(dariBesar || dariSumber) && (
        <div className="v9-kabar v9-selesai-garis">
          {dariBesar && <p>Pada angka jual yang sama, toko 10 kali lebih besar mengurangi untung, tetapi tidak menghapusnya.</p>}
          {dariSumber && <p>Untungnya hilang saat meja memakai sumber harga lain, yang tidak ikut bergeser oleh penjualan itu.</p>}
        </div>
      )}

      <aside className="v9-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Toko tidak memungut biaya, jadi penyerang mendapat kembali tepat CLUB yang dijualnya.</li>
          <li>Meja punya stok tanpa batas.</li>
          <li>Harga terpasang dianggap jujur dan baru, padahal bisa basi atau salah.</li>
          <li>Pembelian dari meja dihitung sebagai {MODAL} dikali harga, tanpa kontrak <code>Desk</code>. Rumus toko dibahas di modul 10.</li>
        </ul>
      </aside>
    </section>
  );
}
