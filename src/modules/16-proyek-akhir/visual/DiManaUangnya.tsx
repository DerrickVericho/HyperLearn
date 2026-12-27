import { useId, useState } from 'react';
import Tebak from '../../13-tulis-ke-hypercore/visual/Tebak';
import { angka, untungRugi } from './format';
import { akibat, keadaan, LANGKAH_AKHIR, nilaiVault, type Cara } from './uang';
import './visual.css';

const KEJADIAN = [
  'Semua uang ada di HyperEVM.',
  'Operator mengirim 400 ke Core.',
  'Kiriman tiba di Core, tetapi kontrak belum mencatatnya.',
  'Kontrak mencatat kiriman itu sudah tiba.',
  'Operator meminta 200 ditarik dari Core ke EVM.',
  '200 keluar dari Core dan belum tiba di EVM.',
  '200 tiba di EVM, tetapi kontrak belum mencatatnya.',
  'Kontrak mencatat tarikan itu sudah tiba.',
];
const KEJADIAN_GAGAL: Record<number, string> = {
  5: 'Penarikan gagal diam-diam: tidak ada yang keluar dari Core.',
  6: 'Tidak ada yang tiba di EVM. Kontrak belum tahu sebabnya.',
  7: 'Catatan ditutup sebagai gagal sesudah 60 blok.',
};

const CARA: { id: Cara; nama: string; arti: string }[] = [
  { id: 'benar', nama: 'Cara benar', arti: 'dua saldo ditambah uang yang sungguh sedang di jalan' },
  { id: 'lupa', nama: 'Lupa yang di jalan', arti: 'hanya saldo EVM ditambah saldo Core' },
  { id: 'ditambah', nama: 'Terus ditambah sampai dicatat', arti: 'dua saldo ditambah jumlah yang dikirim, sampai kontrak mencatatnya tiba' },
];

const TEBAKAN = [
  { teks: 'Budi', kabar: 'Tepat. Vault terbaca 600, jadi share untuk Budi terlalu murah. Ani yang membayar selisihnya.' },
  { teks: 'Ani', kabar: 'Belum tepat. Budi yang untung: vault terbaca 600, jadi share-nya terlalu murah. Ani yang membayar selisihnya.' },
  { teks: 'Tidak ada, uangnya akan tiba', kabar: 'Belum tepat. Uangnya memang tiba, tetapi share Budi sudah telanjur dicetak dengan harga salah. Budi yang untung.' },
  { teks: 'Setoran gagal', kabar: 'Belum tepat. Kontrak tidak tahu ada yang kurang, jadi setorannya berhasil. Budi mendapat share terlalu murah.' },
];

interface Keadaan {
  langkah: number;
  cara: Cara;
  gagal: boolean;
  tutup: boolean;
  tebakan?: number;
}

export function DiManaUangnya() {
  const [k, setK] = useState<Keadaan>({ langkah: 0, cara: 'lupa', gagal: false, tutup: false });
  return <Tampilan {...k} ubah={(baru) => setK((lama) => ({ ...lama, ...baru }))} />;
}

/** Tampilan tanpa state sendiri, supaya tes bisa memeriksa tiap keadaan. */
export function Tampilan({ langkah, cara, gagal, tutup, tebakan, ubah }: Keadaan & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  const terkunci = tebakan === undefined;
  const batas = terkunci ? 1 : LANGKAH_AKHIR;
  const s = keadaan(langkah, gagal);
  const benar = nilaiVault('benar', langkah, gagal);
  const terbaca = nilaiVault(cara, langkah, gagal);
  const a = akibat(terbaca);
  const beda = terbaca === benar ? 'sama dengan yang sebenarnya' : `${terbaca > benar ? 'kelebihan' : 'kurang'} ${angka(Math.abs(terbaca - benar))}`;
  const kejadian = (gagal && KEJADIAN_GAGAL[langkah]) || KEJADIAN[langkah];
  const tertutup = terkunci && langkah === 1;
  const ditolak = tutup && s.tertunda > 0;
  const pindah = (n: number) => { if (n >= 0 && n <= batas) ubah({ langkah: n }); };
  const kabar = tertutup ? 'Akibatnya terbuka sesudah kamu menebak.'
    : ditolak ? 'Setoran dan penarikan ditolak. Tidak ada yang rugi.'
    : `Kalau Budi menyetor, Budi ${untungRugi(a.untungBudi)}. Kalau Citra menarik, Ani ${untungRugi(a.selisihAni)}.`;

  return (
    <section className="v16-akar" aria-label="Di mana uangnya">
      <p>
        <strong>Nilai vault</strong> (NAV, <em>net asset value</em>) adalah nilai seluruh isi vault, di sini dalam HYPE.
        Uang <strong>di jalan</strong> sudah keluar dari satu sisi dan belum terlihat di sisi lain. Kontrak hanya bisa membaca saldo di HyperEVM dan HyperCore.
      </p>
      <p>Vault berisi 1.000 HYPE dengan 1.000 share, jadi mula-mula 1 share bernilai 1 HYPE.</p>

      <div className="v16-nav">
        {/* aria-disabled, bukan disabled, supaya fokus tidak lepas di ujung garis waktu. */}
        <button type="button" aria-disabled={langkah === 0} onClick={() => pindah(langkah - 1)}>Mundur</button>
        <span>Langkah {langkah} dari {LANGKAH_AKHIR}</span>
        <button type="button" aria-disabled={langkah >= batas} onClick={() => pindah(langkah + 1)}>Maju</button>
      </div>
      <p className="v16-kejadian">{kejadian}</p>

      <ul className="v16-wadah">
        {([['HyperEVM', s.evm], ['Di jalan', s.jalan], ['HyperCore', s.core]] as const).map(([nama, isi]) => (
          <li key={nama} className={nama === 'Di jalan' ? 'v16-jalan' : undefined}>
            <span>{nama}</span>
            <strong>{angka(isi)}</strong>
            <span className="v16-isi" aria-hidden="true"><span style={{ transform: `scaleX(${isi / 1000})` }} /></span>
          </li>
        ))}
      </ul>

      <fieldset>
        <legend>Cara kontrak menghitung</legend>
        {CARA.map((c) => (
          <label key={c.id}>
            <input type="radio" name={`${uid}cara`} checked={cara === c.id} onChange={() => ubah({ cara: c.id })} />
            <span>{c.nama} <small>({c.arti})</small></span>
          </label>
        ))}
      </fieldset>

      <dl className="v16-banding">
        <div><dt>Nilai sebenarnya</dt><dd>{angka(benar)}</dd></div>
        <div className={terbaca === benar ? undefined : 'v16-salah'}><dt>Menurut kontrak</dt><dd>{angka(terbaca)} <small>{beda}</small></dd></div>
      </dl>

      {terkunci && langkah === 0 && <p><small>Maju ke langkah 1 untuk menebak.</small></p>}
      {langkah === 1 && (
        <Tebak tanya="Tebak dulu: vault 1.000 HYPE baru mengirim 400 ke Core dan kontrak hanya menjumlah dua saldo. Budi menyetor 100. Siapa yang untung?"
          pilihan={TEBAKAN} terkunci={tebakan} onKunci={(i) => ubah({ tebakan: i })} />
      )}

      <fieldset>
        <legend>Sakelar</legend>
        <label><input type="checkbox" checked={gagal} disabled={terkunci} onChange={(e) => ubah({ gagal: e.target.checked })} /> <span>penarikan gagal diam-diam (terlihat di langkah 5 sampai 7)</span></label>
        <label><input type="checkbox" checked={tutup} disabled={terkunci} onChange={(e) => ubah({ tutup: e.target.checked })} /> <span>tutup selama tertunda (sudah dikirim, belum dicatat tiba atau gagal)</span></label>
      </fieldset>
      {terkunci && <p><small>Sakelar dan langkah berikutnya terbuka sesudah tebakan.</small></p>}

      <h3>Kalau transaksinya terjadi di langkah ini</h3>
      {tertutup ? <p className="v16-tertutup">Akibatnya masih tertutup. Kunci tebakanmu dulu.</p>
        : ditolak ? (
          <p className="v16-tertutup">
            <strong>Ditolak:</strong> setoran dan penarikan ditutup selama ada yang tertunda. Tidak ada yang rugi. Yang dibayar adalah waktu: Budi dan Citra harus menunggu.
          </p>
        ) : (
          <>
            <div className="v16-kartu">
              <div>
                <h4>Budi menyetor 100</h4>
                <p><small>Semua 1.000 share lama milik Ani.</small></p>
                <dl>
                  <dt>Share untuk Budi</dt><dd>{angka(a.shareBudi)}</dd>
                  <dt>Nilai akhir Budi</dt><dd>{angka(a.akhirBudi)}</dd>
                  <dt>Budi</dt><dd>{untungRugi(a.untungBudi)}</dd>
                  <dt>Ani</dt><dd>{untungRugi(-a.untungBudi)}</dd>
                </dl>
              </div>
              <div>
                <h4>Citra menarik 100 share</h4>
                <p><small>Ani memegang 900 share lainnya.</small></p>
                <dl>
                  <dt>Citra menerima</dt><dd>{angka(a.citra)}</dd>
                  <dt>Seharusnya</dt><dd>100</dd>
                  <dt>Ani</dt><dd>{untungRugi(a.selisihAni)}</dd>
                </dl>
              </div>
            </div>
            <p><small>Nilai akhir berarti sesudah semua uang tiba.</small></p>
          </>
        )}
      <p className="v16-suara" role="status">
        Langkah {langkah}. {kejadian} EVM {angka(s.evm)}, di jalan {angka(s.jalan)}, Core {angka(s.core)}. Nilai sebenarnya {angka(benar)}, menurut kontrak {angka(terbaca)}. {kabar}
      </p>

      <aside className="v16-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Hanya HYPE, jadi tanpa harga.</li>
          <li>Tanpa virtual share.</li>
          <li>Kas selalu cukup untuk Citra.</li>
          <li>Hanya satu orang bertransaksi di tiap percobaan.</li>
        </ul>
      </aside>
    </section>
  );
}
