import { useId, useState, type CSSProperties } from 'react';
import {
  AKHIR, cerita, E18, hasilBagi, jalankan, kesimpulan, KIRIMAN, milik, nilai, persis, tanpaPemilik, VIRTUAL, whype,
  type Keadaan, type Kiriman, type Orang, type Rumus, type Skenario,
} from './share';
import './visual.css';

const SKALA = 30; // WHYPE. Cukup untuk isi terbanyak di semua skenario, jadi batangnya selalu bisa dibandingkan.
/** Lebar dalam persen. Hanya di sini jumlah menjadi `number`. */
const persen = (n: bigint) => (Number(n) / 1e18 / SKALA) * 100;
const muatNama = (n: bigint) => n >= (49n * E18) / 10n;

const RUMUS = ['A', 'B', 'C'] as const;
const TULISAN: Record<Rumus, { share: string; aset: string }> = {
  A: { share: 'setoran × semua share ÷ isi vault. Kalau belum ada share: sama dengan setoran.', aset: 'share × isi vault ÷ semua share' },
  B: { share: 'setoran × (semua share + 1) ÷ (isi vault + 1)', aset: 'share × (isi vault + 1) ÷ (semua share + 1)' },
  C: { share: 'setoran × (semua share + 1.000) ÷ (isi vault + 1)', aset: 'share × (isi vault + 1) ÷ (semua share + 1.000)' },
};

export default function ShareDanAset() {
  const uid = useId();
  const [rumus, setRumus] = useState<Rumus>('A');
  const [skenario, setSkenario] = useState<Skenario>(1);
  const [kiriman, setKiriman] = useState<Kiriman>(10);
  const [langkah, setLangkah] = useState(0);

  const daftar = jalankan(rumus, skenario, kiriman);
  const k = daftar[langkah];
  const selesai = langkah === AKHIR;
  const ke = (n: number) => { if (n >= 0 && n <= AKHIR) setLangkah(n); };

  const orang: Orang[] = skenario === 1 ? ['Ani', 'Budi', 'Citra'] : ['Ani', 'Budi'];
  const isiVault = [
    { nama: 'Ani', kelas: 'sa-ani', jumlah: nilai(rumus, k, 'Ani') },
    { nama: 'Budi', kelas: 'sa-budi', jumlah: nilai(rumus, k, 'Budi') },
    { nama: 'Tidak dimiliki siapa pun', kelas: 'sa-kosong', jumlah: tanpaPemilik(rumus, k) },
  ];
  const ubah = (o: Orang) => milik(rumus, k, o) - daftar[0].tangan[o];
  const kataUbah = (o: Orang) => { const u = ubah(o); return u === 0n ? 'sama dengan awal' : u > 0n ? `lebih ${whype(u)} dari awal` : `kurang ${whype(-u)} dari awal`; };
  const ceritaKini = cerita(rumus, skenario, kiriman, langkah);
  const kesimpulanKini = kesimpulan(rumus, skenario, kiriman);

  return (
    <section className="sa-akar" aria-label="Simulasi share dan aset">
      <div className="sa-pilih">
        <Pilihan nama={`${uid}r`} judul="Rumus" isi={RUMUS} nilai={rumus} tulis={(r) => `Rumus ${r}`} pilih={setRumus} />
        <Pilihan nama={`${uid}s`} judul="Kejadian" isi={[1, 2] as const} nilai={skenario} tulis={(s) => `Skenario ${s}`} pilih={(s) => { setSkenario(s); ke(0); }} />
        {skenario === 2 && <Pilihan nama={`${uid}k`} judul="Kiriman Budi, dalam WHYPE" isi={KIRIMAN} nilai={kiriman} tulis={String} pilih={setKiriman} />}
      </div>
      <div className="sa-tombol">
        {/* aria-disabled, bukan disabled, supaya fokus keyboard tidak hilang di ujung */}
        <button aria-disabled={langkah === 0} onClick={() => ke(langkah - 1)}>Mundur</button>
        <button className="sa-utama" aria-disabled={selesai} onClick={() => ke(langkah + 1)}>Maju</button>
        <button aria-disabled={langkah === 0} onClick={() => ke(0)}>Ulang</button>
        <b>Langkah {langkah} dari {AKHIR}</b>
      </div>
      <p className="sa-cerita">{ceritaKini}</p>
      <p className="sa-sr" aria-live="polite">
        {`Rumus ${rumus}, skenario ${skenario}${skenario === 2 ? `, kiriman ${kiriman} WHYPE` : ''}, langkah ${langkah} dari ${AKHIR}. ${ceritaKini} `}
        {`Isi vault ${whype(k.isi)}: ${isiVault.map((b) => `${b.nama} ${whype(b.jumlah)}`).join(', ')}. `}
        {orang.map((o) => `Milik ${o} ${whype(milik(rumus, k, o))}, ${kataUbah(o)}. `).join('')}
        {selesai && `Hasil akhir. ${kesimpulanKini}`}
      </p>

      <div className="sa-isi">
        <div className="sa-gambar">
          <h3>Isi vault <span>{whype(k.isi)}</span></h3>
          <div className="sa-batang sa-vault" aria-hidden="true">
            {isiVault.map((b) => <Potongan key={b.nama} kelas={b.kelas} jumlah={b.jumlah} nama={b.kelas === 'sa-kosong' ? 'tanpa pemilik' : b.nama} />)}
          </div>
          <ul className="sa-kunci sa-pembagian">
            {isiVault.map((b) => <li key={b.nama}><i className={b.kelas} />{b.nama} <b>{whype(b.jumlah)}</b></li>)}
          </ul>

          <div className="sa-orang">
            {orang.map((o) => {
              const [awal, kini, u] = [daftar[0].tangan[o], milik(rumus, k, o), ubah(o)];
              const besar = u < 0n ? -u : u;
              return (
                <div key={o} className={`sa-${o.toLowerCase()}`}>
                  <h3>Milik {o} <span>{whype(kini)}</span> <small>{kataUbah(o)}</small></h3>
                  <div className="sa-batang" aria-hidden="true">
                    <Potongan kelas="sa-di-vault" jumlah={kini - k.tangan[o]} nama="di vault" />
                    <Potongan kelas="sa-di-tangan" jumlah={k.tangan[o]} nama="di tangan" />
                    <Potongan kelas="sa-hilang" jumlah={u < 0n ? besar : 0n} nama="" />
                    <i className="sa-awal" style={{ left: `${persen(awal)}%` }} />
                  </div>
                  <div className={`sa-selisih ${u < 0n ? 'sa-kurang' : ''}`} aria-hidden="true">
                    {u !== 0n && <span style={{ left: `${persen(u < 0n ? kini : awal)}%`, width: `${persen(besar)}%` }}><b>{u < 0n ? '−' : '+'}{whype(besar).replace(' WHYPE', '')}</b></span>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="sa-skala" aria-hidden="true">{[0, 10, 20].map((n) => <span key={n}>{n}</span>)}<span>30 WHYPE</span></div>
          <ul className="sa-kunci sa-legenda" aria-label="Keterangan gambar">
            <li><i className="sa-l-vault" />Warna penuh: ada di vault</li>
            <li><i className="sa-l-tangan" />Warna muda: di tangan</li>
            <li><i className="sa-l-awal" />Garis tegak: jumlah di awal</li>
            <li><i className="sa-hilang" />Kotak putus-putus: kurang dari awal</li>
          </ul>
        </div>

        <div className="sa-hasil">
          <h3>Hasil akhir</h3>
          {selesai ? <p>{kesimpulanKini}</p> : <p className="sa-pudar">Muncul setelah langkah {AKHIR}.</p>}
        </div>

        <div className="sa-angka">
          <HitunganLangkah rumus={rumus} k={k} lalu={daftar[Math.max(0, langkah - 1)]} />
          <table>
            <thead><tr><th scope="col">Pemilik</th><th scope="col">Share</th><th scope="col">Nilainya</th></tr></thead>
            <tbody>
              {(['Ani', 'Budi'] as const).map((o) => <tr key={o}><th scope="row">{o}</th><td>{persis(k.share[o])}</td><td>{whype(nilai(rumus, k, o))}</td></tr>)}
              <tr><th scope="row">Tidak dimiliki siapa pun</th><td>{persis(VIRTUAL[rumus].share)}</td><td>{whype(tanpaPemilik(rumus, k))}</td></tr>
            </tbody>
            <tfoot><tr><th scope="row">Isi vault</th><td colSpan={2}>{whype(k.isi)}</td></tr></tfoot>
          </table>
          <p className="sa-pudar">Nilai WHYPE dibulatkan ke 4 desimal. 1 WHYPE = 10¹⁸ wei. Bagian yang sangat kecil digambar setebal garis.</p>
        </div>
      </div>

      <aside className="sa-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Gas tidak dihitung.</li>
          <li>Urutannya sudah ditentukan. Di jaringan sungguhan, urutan transaksi bisa diperebutkan.</li>
          <li>Harga share di sini hanya naik karena kiriman. Vault sungguhan juga bisa rugi, dan harga share-nya turun.</li>
          {/* Dua catatan ini menjawab kuis 6, jadi baru terbuka setelah skenario 2 selesai. */}
          {selesai && skenario === 2 ? (
            <li>Budi selalu lebih dulu dari Ani. Penyerang sungguhan harus mendahului transaksi korban. Setoran yang menghasilkan 0 share juga diterima, sama seperti <code>deposit</code> bawaan OpenZeppelin. <code>setor</code> di <code>HypeJar</code> v3 menolaknya.</li>
          ) : <li>Satu catatan lagi terbuka di langkah terakhir Skenario 2.</li>}
        </ul>
      </aside>
    </section>
  );
}

function Pilihan<T extends string | number>({ nama, judul, isi, nilai, tulis, pilih }: { nama: string; judul: string; isi: readonly T[]; nilai: T; tulis: (t: T) => string; pilih: (t: T) => void }) {
  return (
    <fieldset>
      <legend>{judul}</legend>
      {isi.map((x) => <label key={x}><input type="radio" name={nama} checked={x === nilai} onChange={() => pilih(x)} /> {tulis(x)}</label>)}
    </fieldset>
  );
}

function Potongan({ kelas, jumlah, nama }: { kelas: string; jumlah: bigint; nama: string }) {
  return <span className={`${kelas} ${jumlah ? 'sa-ada' : ''}`} style={{ '--lebar': `${persen(jumlah)}%` } as CSSProperties}>{muatNama(jumlah) && <b>{nama}</b>}</span>;
}

/** Pembagian di langkah ini, dengan angka persis. */
function HitunganLangkah({ rumus, k, lalu }: { rumus: Rumus; k: Keadaan; lalu: Keadaan }) {
  const { aksi, hitungan: h } = k;
  const v = VIRTUAL[rumus];
  const setor = aksi?.jenis === 'setor';
  const kurung = (s: string) => (s.includes(' ') ? `(${s})` : s);
  const tambah = (n: bigint, maya: bigint) => kurung(maya ? `${persis(n)} + ${persis(maya)}` : persis(n));
  const [semua, isi] = [tambah(lalu.semua, v.share), tambah(lalu.isi, v.wei)];
  return (
    <div className="sa-hitung">
      <h3>Hitungan di langkah ini</h3>
      {!aksi && <p>Belum ada. Share dihitung saat seseorang menyetor.</p>}
      {aksi?.jenis === 'kirim' && <p>Tidak ada pembagian. {aksi.jumlah ? 'Isi vault bertambah, jumlah share tetap.' : 'Isi vault dan jumlah share tetap.'}</p>}
      {aksi && aksi.jenis !== 'kirim' && (
        <>
          <p><b>{setor ? 'Share' : 'Aset'}, Rumus {rumus}:</b> {TULISAN[rumus][setor ? 'share' : 'aset']}</p>
          {h ? (
            <>
              <p className="sa-bagi">{kurung(persis(h.kali[0]))} × {setor ? semua : isi} ÷ {setor ? isi : semua} = {hasilBagi(h)}</p>
              <p>Dibulatkan ke bawah: <b>{persis(h.hasil)} {setor ? 'share' : 'wei'}</b>. Sisa pembagian yang dibuang: {persis(h.sisa)}.</p>
            </>
          ) : <p>{setor ? `Belum ada share, jadi ${persis(aksi.jumlah)} wei menjadi ${persis(k.semua)} share.` : 'Tidak ada share tersisa, jadi tidak ada yang dibagi.'}</p>}
        </>
      )}
    </div>
  );
}
