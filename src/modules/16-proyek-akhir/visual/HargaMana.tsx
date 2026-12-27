import { useId, useState } from 'react';
import Tebak from '../../13-tulis-ke-hypercore/visual/Tebak';
import { angka, untungRugi } from './format';
import { hitung, ORACLE, PAGAR } from './harga';
import './visual.css';

const TEBAKAN = [
  { teks: 'Penyetor baru', kabar: 'Tepat. USDC terbaca terlalu kecil dalam HYPE, jadi share untuk penyetor baru murah.' },
  { teks: 'Yang menarik', kabar: 'Belum tepat. Yang menarik justru dibayar terlalu sedikit. Penyetor baru yang untung: USDC terbaca terlalu kecil dalam HYPE, jadi share-nya murah.' },
  { teks: 'Tidak ada, oracle selalu benar', kabar: 'Belum tepat. Oracle tertinggal beberapa detik. Penyetor baru yang untung: USDC terbaca terlalu kecil dalam HYPE, jadi share-nya murah.' },
];

// g dan d disimpan sebagai per seribu (-10 = -1%), supaya penggesernya bilangan bulat.
const SIAP = [
  { nama: 'Semua tenang', g: 0, d: 0 },
  { nama: 'Oracle tertinggal', g: -10, d: 0 },
  { nama: 'Buku digeser', g: 0, d: 15 },
  { nama: 'Pasar -1%, buku digeser +1%', g: -10, d: 10 },
  { nama: 'Pasar +1%, buku digeser -1%', g: 10, d: -10 },
];

const persen = (n: number) => `${n > 0 ? '+' : ''}${(n / 10).toLocaleString('id-ID', { minimumFractionDigits: 1 })}%`;
// Sumbu 67,8 sampai 72,2 memuat semua posisi penggeser.
const posisi = (harga: number) => `${((harga - 67.8) / 4.4) * 100}%`;

interface Keadaan {
  g: number;
  d: number;
  tebakan?: number;
}

export function HargaMana() {
  const [k, setK] = useState<Keadaan>({ g: -10, d: 0 });
  return <Tampilan {...k} ubah={(baru) => setK((lama) => ({ ...lama, ...baru }))} />;
}

/** Tampilan tanpa state sendiri, supaya tes bisa memeriksa tiap keadaan. */
export function Tampilan({ g, d, tebakan, ubah }: Keadaan & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  const terkunci = tebakan === undefined;
  const h = hitung(g / 1000, d / 1000);
  const kartu = [
    { nama: 'Oracle saja', r: h.oracle, isi: [['Nilai vault', h.oracle.nilai]] as const },
    { nama: 'Tengah buku', r: h.tengah, isi: [['Nilai vault', h.tengah.nilai]] as const },
    { nama: 'Dua sisi', r: h.dua, isi: h.dua ? [['Nilai rendah', h.dua.rendah], ['Nilai tinggi', h.dua.tinggi]] as const : [] },
  ];
  const ringkas = kartu.map(({ nama, r }) => `${nama}: ${r ? `penyetor ${untungRugi(r.penyetor)}, penarik ${untungRugi(r.penarik)}` : 'berhenti melayani'}`).join('. ');

  return (
    <section className="v16-akar" aria-label="Harga mana">
      <dl className="v16-istilah">
        <dt>Oracle</dt><dd>harga acuan dari validator. Diperbarui berkala, jadi bisa tertinggal dari pasar.</dd>
        <dt>Bid</dt><dd>harga beli tertinggi yang sedang menunggu di buku order.</dd>
        <dt>Ask</dt><dd>harga jual terendah yang sedang menunggu di buku order.</dd>
        <dt>Nilai vault (NAV)</dt><dd>nilai seluruh isi vault, di sini dalam HYPE.</dd>
        <dt>Nilai rendah, nilai tinggi</dt><dd>nilai vault dengan hitungan harga paling pelit dan paling murah hati.</dd>
      </dl>
      <p>Vault berisi 500 HYPE dan 35.000 USDC, dengan 1.000 share. Oracle {ORACLE}.</p>

      {(['g', 'd'] as const).map((kunci) => {
        const n = kunci === 'g' ? g : d;
        return (
          <div className="v16-geser" key={kunci}>
            <label htmlFor={uid + kunci}>{kunci === 'g' ? 'Pasar terhadap oracle' : 'Buku digeser seseorang'}: <output>{persen(n)}</output></label>
            <input id={uid + kunci} type="range" min={-15} max={15} step={1} value={n} disabled={terkunci}
              aria-valuetext={persen(n)} onChange={(e) => ubah({ [kunci]: Number(e.target.value) })} />
          </div>
        );
      })}
      <div className="v16-siap" role="group" aria-label="Keadaan siap pakai">
        {SIAP.map((s) => (
          <button key={s.nama} type="button" disabled={terkunci} aria-pressed={g === s.g && d === s.d} onClick={() => ubah({ g: s.g, d: s.d })}>{s.nama}</button>
        ))}
      </div>

      <ul className="v16-garis">
        {([['Oracle', ORACLE, 'oracle'], ['Bid', h.bid, 'bid'], ['Ask', h.ask, 'ask'], ['Harga pasar sebenarnya', h.pasar, 'pasar']] as const).map(([nama, harga, kelas]) => (
          <li key={kelas}>
            <span>{nama}: <strong>{angka(Math.round(harga * 1000) / 1000)}</strong></span>
            <span className="v16-sumbu" aria-hidden="true">
              {PAGAR.map((p) => <i key={p} style={{ left: posisi(p) }} />)}
              <b className={`v16-${kelas}`} style={{ left: posisi(harga) }} />
            </span>
          </li>
        ))}
      </ul>
      <p><small>Garis putus-putus adalah pagar 2% dari oracle: {angka(PAGAR[0])} dan {angka(PAGAR[1])}. Kalau bid atau ask melewatinya, cara dua sisi berhenti melayani.</small></p>

      {terkunci && (
        <p><small>Keadaan sekarang: pasar sudah turun 1% ke 69,3 dan buku mengikutinya, tetapi oracle masih 70. Penggeser dan hasil terbuka sesudah tebakan.</small></p>
      )}
      <Tebak tanya="Tebak dulu: oracle 70, buku terbaru sudah 69,3. Vault memegang USDC dan memakai oracle saja. Siapa yang mengambil untung?"
        pilihan={TEBAKAN} terkunci={tebakan} onKunci={(i) => ubah({ tebakan: i })} />

      {!terkunci && (
        <>
          <p>
            Nilai wajar vault, dihitung dengan harga pasar sebenarnya: <strong>{angka(h.wajar)} HYPE</strong>. Untung dan rugi di bawah diukur terhadapnya, dalam HYPE.
            Penyetor menyetor 1.000 HYPE, penarik menarik 500 share. Pada cara dua sisi, setoran memakai nilai tinggi dan penarikan memakai nilai rendah.
          </p>
          <div className="v16-kartu v16-tiga">
            {kartu.map(({ nama, r, isi }) => (
              <div key={nama} className={r ? undefined : 'v16-berhenti'}>
                <h4>{nama}</h4>
                {r ? (
                  <dl>
                    {isi.flatMap(([judul, n]) => [<dt key={judul}>{judul}</dt>, <dd key={`${judul} angka`}>{angka(n)}</dd>])}
                    <dt>Penyetor</dt><dd>{untungRugi(r.penyetor)}</dd>
                    <dt>Penarik</dt><dd>{untungRugi(r.penarik)}</dd>
                  </dl>
                ) : <p><strong>Berhenti.</strong> Buku lebih dari 2% dari oracle, jadi vault tidak melayani setoran maupun pembayaran.</p>}
              </div>
            ))}
          </div>
          <p>
            Dua sisi kadang merugikan penyetor dan penarik sedikit lebih banyak daripada satu sumber. Itu disengaja: selisihnya tinggal di vault. Coba dua tombol terakhir. Kalau pasar bergerak dan buku digeser balik ke arah oracle, keduanya sepakat pada harga yang salah.
            Dua sisi memperkecil celah, tidak menutupnya.
          </p>
        </>
      )}
      <p className="v16-suara" role="status">{terkunci ? '' : `Pasar ${persen(g)}, buku ${persen(d)}. Nilai wajar ${angka(h.wajar)}. ${ringkas}.`}</p>

      <aside className="v16-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Semua sudah tiba, jadi tidak ada uang di jalan (keluar dari satu sisi, belum terlihat di sisi lain).</li>
          <li>Harga sebenarnya diketahui, padahal di dunia nyata tidak.</li>
          <li>Biaya menggeser buku dan biaya menukar tidak dihitung.</li>
          <li>Tanpa virtual share.</li>
        </ul>
      </aside>
    </section>
  );
}
