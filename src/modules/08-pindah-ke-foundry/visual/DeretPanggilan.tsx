import { useId, useState } from 'react';
import { DERET, jalankan, kecilkanDeret, PENABUNG, rentang, SEMUA, tersisa, type Panggilan } from './deret';
import { usePutar } from './putar';
import './visual.css';

const PERCOBAAN = kecilkanDeret();
const HASIL = tersisa(PERCOBAAN.at(-1)!);
const BUTUH = HASIL.length;

/** `kode` di dalam teks menjadi elemen code. */
const Teks = ({ isi }: { isi: string }) => isi.split('`').map((t, i) => (i % 2 ? <code key={i}>{t}</code> : t));
const siapa = (p: Panggilan) => (p.fungsi === 'passTime' ? 'Waktu' : p.siapa);
const argumen = (p: Panggilan) => (p.fungsi === 'passTime' ? `${p.hari} hari` : p.fungsi === 'withdrawAll' ? 'semua' : `${p.jumlah} HYPE`);

export default function DeretPanggilan() {
  const uid = useId();
  const [dipanggil, setDipanggil] = useState(0);
  const [tebakan, setTebakan] = useState<number[]>([]);
  const [ditolak, setDitolak] = useState('');
  const { langkah, berputar, ke, putar } = usePutar(PERCOBAAN.length, 900);

  const gagalKetemu = dipanggil === DERET.length;
  const menebak = gagalKetemu && langkah === 0;
  const selesai = langkah === PERCOBAAN.length;
  const kini = PERCOBAAN[langkah - 1];
  const sebelum = langkah > 1 ? tersisa(PERCOBAAN[langkah - 2]) : SEMUA;
  const dijalankan = selesai ? HASIL : kini ? kini.sisa : SEMUA.slice(0, dipanggil);
  const { baris } = jalankan(dijalankan);
  const terkunci = !gagalKetemu || tebakan.length < BUTUH || selesai;

  function panggil() {
    if (gagalKetemu) return;
    setDitolak('');
    setDipanggil(dipanggil + 1);
  }
  function tandai(n: number) {
    if (tebakan.includes(n)) { setDitolak(''); return setTebakan(tebakan.filter((x) => x !== n)); }
    if (tebakan.length === BUTUH) return setDitolak('Sudah tiga kartu. Lepas satu dulu kalau ingin menggantinya.');
    setDitolak('');
    setTebakan([...tebakan, n].sort((a, b) => a - b));
  }
  function kecilkan(aksi: () => void) {
    if (!gagalKetemu) return setDitolak('Belum ada kegagalan. Jalankan panggilannya sampai invariant gagal.');
    if (tebakan.length < BUTUH) return setDitolak(`Tandai tiga kartu dulu. Baru ${tebakan.length} yang ditandai.`);
    if (selesai) return;
    setDitolak('');
    aksi();
  }
  function ulangi() {
    ke(0);
    setDipanggil(0);
    setTebakan([]);
    setDitolak('');
  }

  function cerita() {
    if (ditolak) return ditolak;
    if (kini) {
      const dibuang = rentang(kini.buang).replaceAll('-', '\u2011'); // supaya "1-3" tidak terpotong di ujung baris
      const u = jalankan(kini.sisa).baris.at(-1)!;
      const banyak = kini.buang.length > 1;
      return `Percobaan ${langkah}: ulangi dari awal tanpa ${dibuang}. ` + (kini.gagal
        ? `Masih gagal, jadi ${banyak ? 'semuanya' : 'panggilan itu'} dibuang.`
        : `Lulus: \`saverCount()\` ${u.kontrak}, handler ${u.handler}. ${banyak ? 'Ada yang dibutuhkan di dalamnya' : 'Panggilan itu dibutuhkan'}, jadi dikembalikan.`);
    }
    if (menebak) return `Panggilan 12: \`saverCount()\` 4, handler 3. Invariant gagal. ${tebakan.length < BUTUH ? `Sekarang tebak: tandai tiga kartu (${tebakan.length} dari 3).` : 'Tiga kartu ditandai. Sekarang kecilkan.'}`;
    const b = baris.at(-1);
    return b ? `Panggilan ${b.nomor}: \`saverCount()\` ${b.kontrak}, handler ${b.handler}. Sama, jadi lanjut.` : 'Jalankan panggilannya satu per satu, dan perhatikan dua kolom terakhir tabel.';
  }
  const kabar = cerita();
  const akhir = selesai && !ditolak
    ? `Selesai dalam ${PERCOBAAN.length} percobaan. Yang tersisa ${rentang(HASIL)}. ${rentang(tebakan) === rentang(HASIL) ? 'Tebakanmu tepat.' : `Tebakanmu ${rentang(tebakan)}: tidak cukup untuk mengulang kegagalannya.`}`
    : '';

  /** Tanda kartu: kelas untuk bentuknya, teks untuk artinya. */
  function tanda(n: number): [kelas: string, teks: string] {
    const b = baris.find((x) => x.nomor === n);
    if (kini) {
      if (selesai && HASIL.includes(n)) return ['dp-sisa', 'tersisa'];
      if (kini.buang.includes(n)) return kini.gagal ? ['dp-buang dp-baru', 'dibuang'] : ['dp-kembali', 'dikembalikan'];
      if (!sebelum.includes(n)) return ['dp-buang', 'dibuang'];
    }
    if (!b) return ['dp-belum', kini ? '' : 'belum'];
    if (b.kontrak !== b.handler) return ['dp-gagal', '✗ gagal di sini'];
    if (b.dilewati) return ['', 'dilewati: saldo 0'];
    return [!kini && n === dipanggil ? 'dp-kini' : '', kini ? 'dijalankan' : n === dipanggil ? 'baru saja' : 'sudah'];
  }

  return (
    <section className="f8-akar" aria-label="Deret panggilan">
      <div className="f8-cerita">
        <p>Handler memanggil HypeJar <b>versi rusak</b> dua belas kali. Sesudah setiap panggilan, satu invariant diperiksa: jumlah penabung menurut kontrak (<code>saverCount()</code>) sama dengan catatan handler.</p>
      </div>

      <fieldset className={`dp-deret ${ditolak && menebak && tebakan.length < BUTUH ? 'f8-kurang' : ''}`}>
        <legend>{menebak ? 'Tebak dulu. Tiga panggilan mana yang cukup untuk mengulang kegagalan ini?' : selesai ? 'Deret sesudah pengecilan' : langkah ? 'Deret selama pengecilan' : 'Deret 12 panggilan'}</legend>
        <ol>
          {DERET.map((p, i) => {
            const n = i + 1;
            const [kelas, teks] = tanda(n);
            const dipilih = tebakan.includes(n);
            const isi = (
              <>
                <span className="dp-no"><b>{n}</b> {siapa(p)}{menebak && <input type="checkbox" checked={dipilih} aria-disabled={!dipilih && tebakan.length === BUTUH} onChange={() => tandai(n)} />}</span>
                <code>{p.fungsi === 'withdrawAll' ? <>withdraw<wbr />All</> : p.fungsi}</code>
                <span>{argumen(p)}</span>
                <small>{!menebak ? teks : dipilih ? 'ditandai' : n === DERET.length ? '✗ gagal di sini' : ''}</small>
                {langkah > 0 && dipilih && <small className="dp-tebakan">tebakanmu</small>}
              </>
            );
            // key memakai langkah, supaya gerakan kartu diputar lagi saat kartu yang sama dicoba dua kali berturut-turut.
            return <li key={n} className={`${kelas} ${menebak && dipilih ? 'dp-dipilih' : ''}`}>{menebak ? <label>{isi}</label> : <div key={langkah}>{isi}</div>}</li>;
          })}
        </ol>
      </fieldset>

      <div className="dp-isi">
        <div>
          <div className="f8-tombol">
            <button className={gagalKetemu ? '' : 'f8-utama'} aria-disabled={gagalKetemu} onClick={panggil}>Panggilan berikutnya</button>
            <button className={terkunci ? '' : 'f8-utama'} aria-disabled={terkunci} aria-describedby={`${uid}k`} onClick={() => kecilkan(() => ke(langkah + 1))}>Kecilkan satu langkah</button>
            <button aria-disabled={terkunci} aria-describedby={`${uid}k`} onClick={() => kecilkan(putar)}>{berputar ? 'Jeda' : 'Kecilkan sampai selesai'}</button>
            <button onClick={ulangi}>Ulangi</button>
          </div>
          <div className={`f8-kabar dp-kabar ${akhir ? 'f8-selesai' : ''}`}>
            <p id={`${uid}k`} className={ditolak ? 'f8-ditolak' : ''}><Teks isi={kabar} /></p>
            {akhir && (
              <>
                <p><b>{akhir}</b></p>
                <p>Baris yang rusak, dijalankan sesudah setiap penarikan:</p>
                <pre><code>{'if (jar.balance == 0)\n    delete _jars[saver];'}</code></pre>
                <p><code>delete</code> juga menghapus <code>registered</code>. Saat Ani menyetor lagi, kontrak mengira ia penabung baru dan menghitungnya dua kali.</p>
              </>
            )}
          </div>
          <p className="f8-sr" role="status">{berputar ? 'Sedang mengecilkan.' : `${kabar.replaceAll('`', '')} ${akhir}`}</p>
        </div>

        <table className="f8-tabel dp-keadaan">
          <caption>{selesai ? `Deret akhir: ${rentang(HASIL)}` : kini ? `Diulang tanpa ${rentang(kini.buang)}` : 'Keadaan sesudah setiap panggilan'}<small>Saldo dalam HYPE. Kontrak = <code>saverCount()</code>. Handler = penabung menurut catatan handler.</small></caption>
          <thead><tr><th scope="col">#</th><th scope="col" className="dp-lebar">Panggilan</th>{PENABUNG.map((s) => <th key={s} scope="col">{s}</th>)}<th scope="col">Kontrak</th><th scope="col">Handler</th><th scope="col">Cek</th></tr></thead>
          <tbody>
            {baris.map((b, i) => {
              const p = DERET[b.nomor - 1];
              const sama = b.kontrak === b.handler;
              return (
                <tr key={b.nomor} className={!kini && i === baris.length - 1 ? 'f8-kini' : ''}>
                  <td>{b.nomor}</td>
                  <td className="dp-lebar">{siapa(p)} <code>{p.fungsi}</code></td>
                  {b.saldo.map((s, j) => <td key={j}>{s}</td>)}
                  <td>{sama ? b.kontrak : <b>{b.kontrak}</b>}</td><td>{b.handler}</td>
                  <td className={sama ? 'f8-hijau' : 'f8-merah'}>{sama ? '✓ sama' : '✗ beda'}</td>
                </tr>
              );
            })}
            {!baris.length && <tr><td colSpan={8}>Belum ada panggilan.</td></tr>}
          </tbody>
        </table>

        <table className="f8-tabel dp-percobaan">
          <caption>Percobaan mengecilkan</caption>
          <thead><tr><th scope="col">#</th><th scope="col">Dibuang</th><th scope="col">Sisa</th><th scope="col">Hasil</th></tr></thead>
          <tbody>
            {PERCOBAAN.slice(0, langkah).map((p, i) => (
              <tr key={i} className={i === langkah - 1 ? 'f8-kini' : ''}>
                <td>{i + 1}</td><td>{rentang(p.buang)}</td><td>{rentang(p.sisa)}</td>
                <td className={p.gagal ? 'f8-merah' : 'f8-hijau'}>{p.gagal ? '✗ masih gagal' : '✓ lulus, kembalikan'}</td>
              </tr>
            ))}
            {!langkah && <tr><td colSpan={4}>Belum ada.</td></tr>}
          </tbody>
        </table>
      </div>

      <aside className="f8-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Deretnya dipilih tangan dan hanya 12 panggilan. Proyekmu memakai 100 per run.</li>
          <li>Forge juga mengecilkan argumen sesudahnya, misalnya setoran 5 HYPE menjadi 1 wei.</li>
          <li>Jumlah percobaan sebenarnya bisa berbeda. Urutannya mengikuti Foundry v1.11.0.</li>
        </ul>
      </aside>
    </section>
  );
}
