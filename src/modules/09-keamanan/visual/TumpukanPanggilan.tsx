import { useId, useState } from 'react';
import { jejak, kode, VERSI, type Langkah, type Versi } from './tumpukan';
import './visual.css';

const BARIS_KEADAAN: [string, (l: Langkah) => string][] = [
  ['Isi bank', (l) => `${l.bank} HYPE`],
  ['HYPE di kontrak Budi', (l) => `${l.budi} HYPE`],
  ['Catatan Ani', (l) => `${l.catatan.ani}`],
  ['Catatan Budi', (l) => `${l.catatan.budi}`],
  ['Catatan rekan', (l) => `${l.catatan.rekan}`],
  ['Jumlah semua catatan', (l) => `${l.catatan.ani + l.catatan.budi + l.catatan.rekan}`],
  ['Kunci', (l) => (l.kunci === null ? 'tidak ada' : l.kunci ? 'menyala' : 'mati')],
  ['Budi anggota Club', (l) => (l.anggota ? 'ya' : 'belum')],
];

export default function TumpukanPanggilan() {
  const uid = useId();
  const [versi, setVersi] = useState<Versi>('satu');
  const [n, setN] = useState(0);
  /** Tebakan per percobaan, kuncinya "versi-langkah". */
  const [tebakan, setTebakan] = useState<Record<string, boolean>>({});
  const [ditolak, setDitolak] = useState(false);

  const langkah = jejak(versi);
  const kini = langkah[n];
  const lalu = langkah[n - 1];
  const depan = langkah[n + 1];
  const kunci = `${versi}-${n + 1}`;
  const perluTebak = depan?.coba;
  const tertahan = perluTebak !== undefined && tebakan[kunci] === undefined;
  const tebakanKini = tebakan[`${versi}-${n}`];

  const ke = (i: number) => { setDitolak(false); setN(i); };
  function maju() {
    if (tertahan) return setDitolak(true);
    if (depan) ke(n + 1);
  }
  function ulangi() {
    setTebakan(Object.fromEntries(Object.entries(tebakan).filter(([k]) => !k.startsWith(`${versi}-`))));
    ke(0);
  }

  const vonis = kini.coba && tebakanKini !== undefined
    ? `Tebakanmu ${tebakanKini ? 'masuk' : 'ditolak'}: ${tebakanKini === kini.coba.masuk ? 'tepat' : 'meleset'}.`
    : '';

  return (
    <section className="v9-akar" aria-label="Tumpukan panggilan">
      <fieldset className="v9-pilih">
        <legend>Versi bank</legend>
        {VERSI.map(([v, nama]) => (
          <label key={v}>
            <input type="radio" name={`${uid}v`} checked={versi === v} onChange={() => { setVersi(v); ke(0); }} /> {nama}
          </label>
        ))}
      </fieldset>

      <div className="tp-kendali">
        <div className="v9-kabar">
          <p id={`${uid}k`}><b>Langkah {n + 1}.</b> {kini.ket} {vonis && <b>{vonis}</b>}</p>
          {!depan && <p className="v9-selesai">Selesai. Pilih versi lain untuk membandingkan.</p>}
        </div>
        {perluTebak && (
          <fieldset className={`v9-tebak ${ditolak ? 'v9-kurang' : ''}`}>
            <legend>Tebak dulu. {perluTebak.pintu} yang dipanggil dari receive(): masuk atau ditolak?</legend>
            {[true, false].map((masuk) => (
              <label key={String(masuk)}>
                <input type="radio" name={`${uid}t`} checked={tebakan[kunci] === masuk}
                  onChange={() => { setTebakan({ ...tebakan, [kunci]: masuk }); setDitolak(false); }} /> {masuk ? 'Masuk' : 'Ditolak'}
              </label>
            ))}
            {ditolak && <p className="v9-merah">Pilih tebakanmu dulu.</p>}
          </fieldset>
        )}
        <div className="v9-tombol">
          <button className="v9-utama" aria-disabled={!depan || tertahan} aria-describedby={`${uid}k`} onClick={maju}>Maju</button>
          <button aria-disabled={n === 0} onClick={() => n > 0 && ke(n - 1)}>Mundur</button>
          <button onClick={ulangi}>Ulangi</button>
        </div>
        <p className="v9-sr" role="status">Langkah {n + 1}. {kini.ket} {vonis} {tertahan ? 'Tebak dulu sebelum maju.' : ''}</p>
      </div>

      <div className="tp-panel">
        <div className="tp-kiri">
        <div>
          <h3>Tumpukan panggilan</h3>
          <ol className="tp-tumpukan">
            {kini.tumpukan.map((nama, i) => {
              const atas = i === kini.tumpukan.length - 1;
              const gagal = atas && kini.coba?.masuk === false;
              return (
                <li key={`${versi}-${i}-${nama}`} className={gagal ? 'tp-gagal' : atas ? 'tp-atas' : ''}>
                  <code>{nama}</code>
                  <small>{gagal ? `✗ ditolak, "${kini.coba!.alasan}"` : atas ? '▶ sedang berjalan' : 'menunggu'}</small>
                </li>
              );
            }).reverse()}
          </ol>
        </div>

        <table className="v9-tabel">
          <caption>Isi dan catatan bank</caption>
          <tbody>
            {BARIS_KEADAAN.map(([nama, nilai]) => {
              const berubah = lalu && nilai(lalu) !== nilai(kini);
              return (
                <tr key={nama} className={berubah ? 'v9-berubah' : ''}>
                  <th scope="row">{nama}</th>
                  <td>{nilai(kini)}{berubah && <small> (tadi {nilai(lalu).replace(' HYPE', '')})</small>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>

        <div className="tp-kode">
          <h3>Kode</h3>
          {kode(versi).map(([judul, baris]) => (
            <figure key={judul}>
              <figcaption>{judul}</figcaption>
              <pre><code>
                {baris.map((b, i) => {
                  const aktif = b.id === kini.baris;
                  const inden = b.teks.length - b.teks.trimStart().length;
                  return (
                    <span key={i} className={aktif ? 'tp-aktif' : ''} aria-current={aktif ? 'step' : undefined}
                      style={{ paddingLeft: `calc(${inden / 2}ch + 2.5ch)` }}>
                      {aktif && <i aria-hidden="true">▶</i>}{b.teks.trimStart()}
                    </span>
                  );
                })}
              </code></pre>
            </figure>
          ))}
        </div>
      </div>

      <aside className="v9-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Kunci digambar sebagai <code>bool</code> di storage supaya terlihat. OpenZeppelin memakai transient storage.</li>
          <li>Gas tidak ditampilkan. Angka HYPE ditulis tanpa satuan wei.</li>
          <li>Percobaan yang gagal ditangkap <code>try/catch</code>. Tanpa itu, seluruh penarikan batal.</li>
          <li>Isi fungsi pembantu ditaruh langsung di fungsi pemanggilnya supaya barisnya berurutan.</li>
        </ul>
      </aside>
    </section>
  );
}
