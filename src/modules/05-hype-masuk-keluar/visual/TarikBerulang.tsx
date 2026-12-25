import { useEffect, useState, type CSSProperties } from 'react';
import { AKHIR, BARIS_CALL, BARIS_TRY, jumlahCatatan, KODE, kurang, LANGKAH, tumpukan, type Panggilan, type Versi } from './langkah';
import './visual.css';

const kurangiGerak = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** `kode` di dalam teks menjadi elemen code. */
const Teks = ({ isi }: { isi: string }) => isi.split('`').map((t, i) => (i % 2 ? <code key={i}>{t}</code> : t));

export default function TarikBerulang() {
  const [versi, setVersi] = useState<Versi>('A');
  const [langkah, setLangkah] = useState(0);
  // 0 berarti diam. Selama fase lain, angka dan hasil masih milik langkah sebelumnya, dan berganti setelah gerakannya selesai.
  const [fase, setFase] = useState(0);
  const jalan = fase > 0;

  const daftar = LANGKAH[versi];
  const akhir = daftar.length - 1;
  const tuju = daftar[langkah];
  const lalu = daftar[Math.max(0, langkah - 1)];
  const angka = jalan ? lalu : tuju;
  const kirim = tuju.tanganBudi > lalu.tanganBudi;
  const keluar = Math.max(0, lalu.kedalaman - tuju.kedalaman);

  // Panggilan masuk dan kiriman HYPE butuh satu fase. Panggilan yang selesai beruntun butuh satu fase untuk tiap panggilan.
  useEffect(() => {
    if (!fase) return;
    const t = setTimeout(() => setFase(fase <= keluar ? fase + 1 : 0), kirim ? 1300 : keluar ? 550 : 700);
    return () => clearTimeout(t);
  }, [fase, langkah, keluar, kirim]);

  function ke(n: number, gerak = false) {
    if (n < 0 || n > akhir) return;
    setLangkah(n);
    setFase(gerak && !kurangiGerak() ? 1 : 0);
  }
  function gantiVersi(v: Versi) {
    setVersi(v);
    ke(0);
  }

  // Panggilan yang sedang memegang kendali. Semua panggilan di luarnya menunggu.
  const aktif = jalan ? Math.max(1, lalu.kedalaman - fase + 1) : tuju.kedalaman;
  const sorot = !jalan ? tuju.sesudah
    : !keluar ? tuju.selama
    : fase === 1 ? lalu.sesudah
    : aktif % 2 ? { celengan: tuju.selama.celengan } : { budi: [BARIS_TRY] };
  const terlihat = !jalan ? tuju.kedalaman : keluar ? Math.min(lalu.kedalaman, aktif + 1) : tuju.kedalaman;
  const status = (i: number) => {
    if (i < aktif) return 'menunggu';
    if (!jalan) return tuju.status;
    if (keluar && i === lalu.kedalaman) return lalu.status;
    return i === aktif ? 'sedang berjalan' : keluar ? 'selesai' : 'dipanggil';
  };
  const tadi = (n: 'isiCelengan' | 'tanganBudi' | 'catatanBudi') => (!jalan && tuju[n] !== lalu[n] ? `tadi ${lalu[n]}` : '');
  const diumumkan = jalan ? langkah - 1 : langkah;
  const s = daftar[diumumkan];
  const pengumuman = `Versi ${versi}, langkah ${diumumkan} dari ${akhir}. ${s.aksi} ${s.hasil} ${diumumkan === akhir ? AKHIR[versi] : ''} `
    + `Isi celengan ${s.isiCelengan} HYPE, kontrak Budi memegang ${s.tanganBudi} HYPE. Catatan Budi ${s.catatanBudi}, catatan Ani ${s.catatanAni}.`
    + (kurang(s) ? ' Isi celengan lebih kecil dari jumlah catatan.' : '');

  return (
    <section className="tb-akar" aria-label="Simulasi tarik berulang">
      <div className="tb-kontrol">
        <fieldset>
          <legend>Kode celengan</legend>
          {(['A', 'B'] as const).map((v) => (
            <label key={v}><input type="radio" name="tb-versi" checked={v === versi} onChange={() => gantiVersi(v)} /> Versi {v}</label>
          ))}
        </fieldset>
        <div className="tb-tombol">
          {/* aria-disabled, bukan disabled, supaya fokus keyboard tidak hilang di ujung */}
          <button aria-disabled={langkah === 0} onClick={() => ke(langkah - 1)}>Mundur</button>
          <button className="tb-utama" aria-disabled={langkah === akhir} onClick={() => ke(langkah + 1, true)}>Maju</button>
          <button aria-disabled={langkah === 0} onClick={() => ke(0)}>Ulang</button>
        </div>
        <b>Langkah {langkah} dari {akhir}</b>
      </div>
      <div className="tb-cerita">
        <p><Teks isi={tuju.aksi} />{!jalan && <> <Teks isi={tuju.hasil} /></>}</p>
        {langkah === akhir && !jalan && <p><b>Hasil akhir.</b> {AKHIR[versi]}</p>}
      </div>
      <p className="tb-sr" aria-live="polite">{pengumuman.replaceAll('`', '')}</p>

      <div className="tb-isi">
        <div className="tb-kode">
          <Kode judul={`Celengan, Versi ${versi}`} baris={KODE[versi]} sorot={sorot.celengan} tunggu={BARIS_CALL[versi]} menunggu={Math.floor(aktif / 2)} />
          <Kode judul="Kontrak milik Budi" baris={KODE.budi} sorot={sorot.budi} tunggu={BARIS_TRY} menunggu={Math.floor(Math.max(0, aktif - 1) / 2)} />
          <p className="tb-kecil"><code>try ... catch</code>: kode Budi tetap lanjut walau panggilannya ditolak.</p>
        </div>

        <div className="tb-tumpukan">
          <h3>Tumpukan panggilan, dari luar ke dalam</h3>
          {terlihat === 0 ? <p>Belum ada panggilan.</p> : (
            <Rangka
              isi={tumpukan(versi, terlihat)} i={1} aktif={aktif} status={status}
              // Selama animasi, panggilan terdalam bisa sedang masuk atau sedang keluar.
              batas={!jalan ? terlihat : keluar ? aktif : lalu.kedalaman}
              gerak={keluar ? 'tb-keluar' : kirim ? 'tb-masuk tb-setelah-koin' : 'tb-masuk'}
            />
          )}
        </div>

        <div className="tb-angka">
          <div className="tb-hype">
            <div className="tb-kotak">
              <h3>Isi celengan</h3>
              <p><b data-uji="isi">{angka.isiCelengan}</b> HYPE <small>{tadi('isiCelengan')}</small></p>
            </div>
            <div className="tb-panah">{kirim && <span>1 HYPE</span>}</div>
            <div className="tb-kotak">
              <h3>Kontrak Budi</h3>
              <p><b data-uji="budi">{angka.tanganBudi}</b> HYPE <small>{tadi('tanganBudi')}</small></p>
            </div>
            {/* Koin memakai keadaan tujuan, jadi koinlah yang bergerak lebih dulu. Mundur dan Ulang tidak dianimasikan. */}
            {[0, 1, 2].map((n) => (
              <i key={n} aria-hidden="true" className={`tb-koin${n >= tuju.isiCelengan ? ' tb-di-budi' : ''}${jalan ? ' tb-gerak' : ''}`}
                style={{ '--n': n >= tuju.isiCelengan ? 2 - n : n } as CSSProperties}>1</i>
            ))}
          </div>
          <div className="tb-kotak tb-catatan">
            <h3>Catatan celengan (<code>saldo</code>)</h3>
            <dl>
              <div><dt>Budi</dt><dd><b data-uji="catatan-budi">{angka.catatanBudi}</b> <small>{angka.tanganBudi > 0 && angka.catatanBudi > 0 ? 'belum dikurangi' : tadi('catatanBudi')}</small></dd></div>
              <div><dt>Ani</dt><dd><b data-uji="catatan-ani">{angka.catatanAni}</b></dd></div>
            </dl>
          </div>
          <p className="tb-banding">
            <b>HYPE dibanding catatan:</b> isi celengan {angka.isiCelengan}, jumlah catatan {jumlahCatatan(angka)}.{' '}
            {kurang(angka) && <strong>Isi celengan lebih kecil dari jumlah catatan</strong>}
          </p>
        </div>
      </div>

      <ul className="tb-legenda" aria-label="Keterangan warna">
        <li><i className="tb-sekarang" />Posisi kode sekarang</li>
        <li><i className="tb-tunggu" />Menunggu panggilan di dalamnya selesai</li>
        <li><i className="tb-contoh-koin">1</i>1 HYPE</li>
      </ul>

      <aside className="tb-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Hanya panggilan yang penting yang ditampilkan. EVM menjalankan banyak instruksi di antaranya (modul 7).</li>
          <li>Budi di sini adalah kontrak. Wallet biasa tidak menjalankan kode saat menerima HYPE.</li>
          <li>Gas tidak dipotong dari saldo. Di jaringan asli, pengirim transaksi juga membayar gas.</li>
          <li>Budi menyetor dan menarik dalam satu transaksi. Setorannya sudah selesai di langkah 0.</li>
        </ul>
      </aside>
    </section>
  );
}

function Kode({ judul, baris, sorot = [], tunggu, menunggu }: { judul: string; baris: string[]; sorot?: number[]; tunggu: number; menunggu: number }) {
  return (
    <div>
      <h3>{judul}</h3>
      <ol>
        {baris.map((b, i) => {
          const sekarang = sorot.includes(i + 1);
          const diam = !sekarang && tunggu === i + 1 && menunggu > 0;
          return (
            <li key={i} className={sekarang ? 'tb-sekarang' : diam ? 'tb-tunggu' : undefined} style={{ '--d': b.search(/\S/) / 4 } as CSSProperties}>
              <code>{b.trim()}</code>
              {sorot.at(-1) === i + 1 && <span>sekarang</span>}
              {diam && <span>{menunggu} menunggu</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Kotak di dalam kotak: setiap panggilan memuat panggilan yang ia tunggu. */
function Rangka({ isi, i, aktif, status, batas, gerak }: { isi: Panggilan[]; i: number; aktif: number; status: (i: number) => string; batas: number; gerak: string }) {
  const p = isi[i - 1];
  const masuk = i > batas && gerak !== 'tb-keluar';
  return (
    <ol>
      <li className={`${i === aktif ? 'tb-sekarang' : i < aktif ? 'tb-tunggu' : ''} ${i > batas ? gerak : ''}`}>
        <div>
          <b>{p.nama}</b>
          <span>di {p.milik}{p.rincian && !masuk && <>, <code>{p.rincian}</code></>}</span>
          <em>{status(i)}</em>
        </div>
        {i < isi.length && <Rangka {...{ isi, aktif, status, batas, gerak }} i={i + 1} />}
      </li>
    </ol>
  );
}
