import { useId, useState, type CSSProperties } from 'react';
import { ACAK, bitDari, gagal, kecilkanAngka, TERBESAR, tersimpan, type Percobaan } from './pengecilan';
import { usePutar } from './putar';
import './visual.css';

const letak = (x: number) => `${(x / TERBESAR) * 100}%`;
/** Angka bulat di dalam rentang, atau undefined. */
const baca = (teks: string, dari: number) => {
  const n = Number(teks);
  return teks.trim() && Number.isInteger(n) && n >= dari && n <= TERBESAR ? n : undefined;
};

function jelaskan(p: Percobaan) {
  const cara = p.antara ? `Cari di tengah antara ${p.antara[0]} dan ${p.antara[1]}: ${p.dicoba}.`
    : p.cara.startsWith('hapus') ? `${p.dari} = ${bitDari(p.dari).join(' + ')}. ${p.cara[0].toUpperCase()}${p.cara.slice(1)}: tinggal ${p.dicoba}.`
    : `Coba angka kecil dulu: ${p.dicoba}.`;
  return `${cara} Tersimpan ${tersimpan(p.dicoba)}, jadi ${p.gagal ? `masih gagal. Simpan ${p.dicoba}.` : `lulus. Tetap di ${p.terkecil}.`}`;
}

export default function PengecilAngka() {
  const uid = useId();
  const [acak, setAcak] = useState(0);
  const [awal, setAwal] = useState(ACAK.at(-1)!);
  const [teksTebakan, setTeksTebakan] = useState('');
  const [teksAwal, setTeksAwal] = useState('');
  const [ditolak, setDitolak] = useState<'' | 'acak' | 'tebak' | 'awal'>('');
  /** Kendali angka awal menyebut 256, jadi baru dibuka sesudah pengecilan pertama selesai. */
  const [terbuka, setTerbuka] = useState(false);

  const percobaan = kecilkanAngka(awal);
  const { langkah, berputar, ke, putar } = usePutar(percobaan.length, 550);
  const tebakan = baca(teksTebakan, 1);
  const ketemu = acak === ACAK.length;
  const selesai = langkah === percobaan.length;
  if (selesai && !terbuka) setTerbuka(true);
  const mulai = langkah > 0 || terbuka;

  const kini = percobaan[langkah - 1];
  const terkecil = kini?.terkecil ?? (ketemu ? awal : undefined);
  // Awal dari pelajar menggantikan ketiga masukan acak.
  const masukan = awal === ACAK.at(-1) ? ACAK.slice(0, acak) : [awal];
  const titik = [
    ...masukan.map((x, i) => ({ x, dari: x, cara: awal === ACAK.at(-1) ? `masukan acak ${i + 1}` : 'angka awal', no: '', hasil: gagal(x) ? 'gagal' : 'lulus' })),
    ...percobaan.slice(0, langkah).map((p, i) => ({ x: p.dicoba, dari: p.dari, cara: p.cara, no: `${i + 1}`, hasil: p.gagal ? `gagal, simpan ${p.dicoba}` : 'lulus' })),
  ];

  function kecilkan(aksi: () => void) {
    if (!ketemu) return setDitolak('acak');
    if (tebakan === undefined) return setDitolak('tebak');
    if (selesai) return;
    setDitolak('');
    aksi();
  }
  function cobaAcak() {
    if (ketemu) return;
    setDitolak('');
    setAcak(acak + 1);
  }
  function mulaiDari() {
    const n = baca(teksAwal, 256);
    if (n === undefined) return setDitolak('awal');
    setDitolak('');
    setAwal(n);
    ke(0);
  }
  function ulangi() {
    ke(0);
    setAcak(0);
    setAwal(ACAK.at(-1)!);
    setTeksTebakan('');
    setTeksAwal('');
    setDitolak('');
    setTerbuka(false);
  }

  const terakhir = masukan.at(-1);
  const kabar =
    ditolak === 'acak' ? 'Belum ada yang bisa dikecilkan. Coba masukan acak sampai ada yang gagal.'
    : ditolak === 'tebak' ? `Isi tebakanmu dulu, angka bulat 1 sampai ${TERBESAR}.`
    : ditolak === 'awal' ? `Angka awal harus bilangan bulat 256 sampai ${TERBESAR}. Di bawah itu tidak ada yang gagal.`
    : kini ? jelaskan(kini)
    : terakhir === undefined ? 'Mulai dengan masukan acak, seperti yang dilakukan forge.'
    : `Masukan ${terakhir}: tersimpan ${tersimpan(terakhir)}. ${!gagal(terakhir) ? 'Sama, jadi lulus.' : `Berbeda, jadi gagal. ${tebakan === undefined ? 'Isi tebakanmu, lalu kecilkan.' : 'Sekarang kecilkan.'}`}`;
  const akhir = selesai && !ditolak
    ? `Selesai dalam ${percobaan.length} percobaan. Yang tersisa ${terkecil}. ${tebakan === terkecil ? 'Tebakanmu tepat.' : `Tebakanmu ${tebakan}.`}`
    : '';
  const terkunci = !ketemu || tebakan === undefined || selesai;

  return (
    <section className="f8-akar" aria-label="Pengecil angka">
      <div className="pa-isi">
        <div className="pa-kiri">
          <div className="f8-cerita">
            <p>Untuk menghemat storage, lama kunci disimpan sebagai <code>uint8</code> hari:</p>
            <pre><code>{'// days_ boleh 1 sampai 365\nuint8 lockDays = uint8(days_);'}</code></pre>
            <p><b>Sifat yang diuji:</b> lama kunci yang tersimpan sama dengan yang diminta.</p>
          </div>
          <div className={`f8-tebak ${ditolak === 'tebak' ? 'f8-kurang' : ''}`}>
            <label htmlFor={`${uid}t`}>Tebak dulu. Angka berapa yang akan tersisa di akhir?</label>
            <input id={`${uid}t`} type="number" min={1} max={TERBESAR} step={1} value={teksTebakan} readOnly={mulai}
              aria-invalid={ditolak === 'tebak'} onChange={(e) => { setTeksTebakan(e.target.value); setDitolak(''); }} />
            {mulai && <small>tebakan terkunci</small>}
          </div>
          <div className="f8-tombol">
            <button className={ketemu ? '' : 'f8-utama'} aria-disabled={ketemu} onClick={cobaAcak}>Coba masukan acak</button>
            <button className={terkunci ? '' : 'f8-utama'} aria-disabled={terkunci} aria-describedby={`${uid}k`} onClick={() => kecilkan(() => ke(langkah + 1))}>Kecilkan satu langkah</button>
            <button aria-disabled={terkunci} aria-describedby={`${uid}k`} onClick={() => kecilkan(putar)}>{berputar ? 'Jeda' : 'Kecilkan sampai selesai'}</button>
            <button onClick={ulangi}>Ulangi</button>
          </div>
          <div className={`f8-kabar pa-kabar ${akhir ? 'f8-selesai' : ''}`}>
            <p id={`${uid}k`} className={ditolak ? 'f8-ditolak' : ''}>{kabar}</p>
            {akhir && (
              <>
                <p><b>{akhir}</b></p>
                <p>256 adalah 2<sup>8</sup>. <code>uint8</code> hanya memuat 0 sampai 255, jadi 256 tersimpan sebagai 0. {awal !== 256 && `Angka ${awal} tidak menunjuk ke sana.`}</p>
              </>
            )}
          </div>
          <p className="f8-sr" role="status">{berputar ? 'Sedang mengecilkan.' : `${kabar} ${akhir}`}</p>
          {terbuka && (
            <form className="pa-awal" noValidate onSubmit={(e) => { e.preventDefault(); mulaiDari(); }}>
              <label htmlFor={`${uid}a`}>Angka awal lain, 256 sampai {TERBESAR}</label>
              <input id={`${uid}a`} type="number" min={256} max={TERBESAR} step={1} value={teksAwal} aria-invalid={ditolak === 'awal'} onChange={(e) => { setTeksAwal(e.target.value); setDitolak(''); }} />
              <button>Mulai dari angka ini</button>
            </form>
          )}
        </div>

        <div className="pa-gambar">
          <p className="pa-terkecil">Angka terkecil yang masih gagal: <b>{terkecil ?? 'belum ada'}</b></p>
          <div className="pa-garis" role="img"
            aria-label={`Garis angka 1 sampai ${TERBESAR}. ${titik.map((t) => `${t.x} ${t.hasil.split(',')[0]}`).join(', ') || 'Belum ada titik'}.${selesai ? ' Lulus dari 1 sampai 255, gagal dari 256 sampai 365.' : ''}`}>
            <div className="pa-bidang">
              {selesai && <div className="pa-daerah" style={{ left: letak(256) }}><span>256 sampai 365 gagal</span></div>}
              {[1, 100, 200, 300, TERBESAR].map((x) => <span key={x} className="pa-skala" style={{ left: letak(x) }}>{x}</span>)}
              {terkecil !== undefined && <i className="pa-batas" style={{ left: letak(terkecil) }} />}
              {titik.map((t, i) => {
                const g = gagal(t.x);
                return (
                  <span key={`${awal}-${i}`} className={`pa-titik ${g ? 'pa-gagal' : ''} ${g || t.x < 100 ? '' : 'pa-kiri-titik'} ${i === titik.length - 1 ? 'pa-baru' : ''}`}
                    style={{ left: letak(t.x), top: `calc(${i} * var(--baris))`, '--geser': (t.dari - t.x) / TERBESAR } as CSSProperties}>
                    <i /><b>{t.x} {g ? 'gagal' : 'lulus'}</b>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <table className="f8-tabel pa-tabel">
          <caption>Daftar percobaan</caption>
          <thead><tr><th scope="col">#</th><th scope="col">Cara</th><th scope="col">Dicoba</th><th scope="col">Tersimpan</th><th scope="col">Hasil</th></tr></thead>
          <tbody>
            {titik.map((t, i) => (
              <tr key={i} className={i === titik.length - 1 ? 'f8-kini' : ''}>
                <td>{t.no}</td><td className="pa-cara">{t.cara}</td><td>{t.x}</td><td>{tersimpan(t.x)}</td>
                <td className={gagal(t.x) ? 'f8-merah' : 'f8-hijau'}>{gagal(t.x) ? '✗' : '✓'} {t.hasil}</td>
              </tr>
            ))}
            {!titik.length && <tr><td colSpan={5}>Belum ada.</td></tr>}
          </tbody>
        </table>
      </div>

      <aside className="f8-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Forge memberi angka <code>uint256</code> yang lalu dilipat <code>bound</code> ke 1 sampai 365. Di sini angkanya langsung dalam hari. Pada masukan asli, 0 dilipat menjadi 1, dan hasil percobaannya sama.</li>
          <li>Urutan pengecilannya mengikuti Foundry v1.11.0 dan bisa berubah di versi lain.</li>
          <li>Ketiga masukan acaknya sudah ditentukan. Forge memilih masukan baru setiap kali.</li>
        </ul>
      </aside>
    </section>
  );
}
