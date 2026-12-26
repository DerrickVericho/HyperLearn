import { useId, useState } from 'react';
import { batasLangkah, garisWaktu, JUMLAH, SALDO_AWAL, type Jalur } from './perjalanan';
import { tulis } from './payload';
import Tebak from './Tebak';
import './visual.css';

const STATUS = [
  { teks: 'Berhasil', kabar: 'Tepat. CoreWriter tidak melihat saldo. Ia hanya menerbitkan event, jadi transaksinya berhasil.' },
  { teks: 'Revert', kabar: 'Belum tepat. CoreWriter tidak melihat saldo, jadi tidak ada yang membuat transaksinya revert. Statusnya berhasil.' },
  { teks: 'Tertunda', kabar: 'Belum tepat. Transaksi EVM selesai di bloknya. Yang ditunda adalah aksinya. Statusnya berhasil.' },
];
const ARTI = [
  { teks: 'Pasti gagal, karena saldonya tidak berubah', kabar: 'Belum tepat. Docs hanya menyebut "a few seconds", tanpa batas pasti. Aksinya bisa jadi masih antre.' },
  { teks: 'Belum tentu gagal, karena mungkin masih antre', kabar: 'Tepat. Kontrak tetap menunggu sampai tenggat yang ia pilih sendiri. Mengirim lagi sekarang bisa menjadi dua kali.' },
  { teks: 'Pasti berhasil, karena transaksinya sukses', kabar: 'Belum tepat. Status transaksi EVM tidak berkata apa-apa tentang hasil di Core. Aksinya bisa jadi masih antre.' },
];

const LAJUR = [['evm', 'Transaksi EVM'], ['core', 'HyperCore'], ['kontrak', 'Yang dibaca kontrak']] as const;

interface Keadaan {
  jalur: Jalur;
  langkah: number;
  tebakStatus?: number;
  tebakArti?: number;
}

export default function PerjalananAksi() {
  const [k, setK] = useState<Keadaan>({ jalur: 'gagal', langkah: 0 });
  return <Tampilan {...k} ubah={(baru) => setK((lama) => ({ ...lama, ...baru }))} />;
}

/** Tampilan tanpa state sendiri, supaya tes bisa memeriksa tiap keadaan. */
export function Tampilan({ jalur, langkah, tebakStatus, tebakArti, ubah }: Keadaan & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  const batas = batasLangkah(jalur, tebakStatus, tebakArti);
  const kini = Math.min(langkah, batas);
  const semua = garisWaktu(jalur);
  const s = semua[kini];
  const terkunciBerhasil = tebakStatus === undefined;
  const pindah = (n: number) => { if (n >= 0 && n <= batas) ubah({ langkah: n }); };

  return (
    <section className="v13-akar" aria-label="Perjalanan satu aksi">
      <p>Kontrak memindahkan {tulis(JUMLAH, 6)} USD dari perp ke spot. Saldo perp sebelum mengirim: {tulis(SALDO_AWAL[jalur], 6)} (angka buatan).</p>
      <fieldset className="v13-pilih">
        <legend>Jalur</legend>
        {(['gagal', 'berhasil'] as const).map((j) => (
          <label key={j}>
            <input type="radio" name={`${uid}jalur`} checked={jalur === j} disabled={j === 'berhasil' && terkunciBerhasil} onChange={() => ubah({ jalur: j })} /> aksinya {j}
          </label>
        ))}
      </fieldset>
      {terkunciBerhasil && <p><small>Jalur berhasil terbuka sesudah tebakan pertama.</small></p>}

      <div className="v13-nav">
        {/* aria-disabled, bukan disabled, supaya fokus tidak lepas di ujung garis waktu. */}
        <button type="button" aria-disabled={kini === 0} onClick={() => pindah(kini - 1)}>Mundur</button>
        <span>Langkah {kini} dari {semua.length - 1}</span>
        <button type="button" aria-disabled={kini === batas} onClick={() => pindah(kini + 1)}>Maju</button>
      </div>
      {jalur === 'gagal' && kini === batas && batas < 5 && <p><small>Tebak dulu untuk maju.</small></p>}

      {jalur === 'gagal' && kini <= 1 && (
        <Tebak tanya="Aksi ini akan gagal di HyperCore. Apa status transaksi EVM-nya?" pilihan={STATUS} terkunci={tebakStatus} onKunci={(i) => ubah({ tebakStatus: i })} />
      )}
      {jalur === 'gagal' && kini >= 4 && (
        <Tebak tanya="Kontrak tidak melihat lajur HyperCore. Di blok berikutnya ia membaca saldo perp masih 40. Apa artinya?" pilihan={ARTI} terkunci={tebakArti} onKunci={(i) => ubah({ tebakArti: i })} />
      )}

      <div className="v13-rel" aria-hidden="true">
        <span style={{ transform: `translateX(${kini * 100}%)` }} />
      </div>
      <table className="v13-waktu">
        <caption>Skala waktu tidak lurus: jarak antarkolom sama, waktunya tidak.</caption>
        <thead>
          <tr>
            <th scope="col">Lajur</th>
            {semua.map((l, n) => (
              <th key={n} scope="col" className={n === kini ? 'v13-kini' : undefined} aria-current={n === kini ? 'step' : undefined}>
                {n}{n <= kini && <>. {l.waktu}</>}{n === kini && <span className="v13-tanda"> (sekarang)</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LAJUR.map(([kunci, nama]) => (
            <tr key={kunci}>
              <th scope="row">{nama}</th>
              {semua.map((l, n) => (
                <td key={n} className={[n === kini && 'v13-kini', n <= kini && kunci === 'core' && l.ditolak && 'v13-ditolak'].filter(Boolean).join(' ') || undefined}>
                  {n <= kini ? l[kunci] : <><span aria-hidden="true">...</span><span className="v13-suara">belum</span></>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="v13-suara" role="status">Langkah {kini}, {s.waktu}. Transaksi EVM: {s.evm}. HyperCore: {s.core.replace(/\.$/, '')}. Kontrak: {s.kontrak}.</p>
      {kini === 5 && jalur === 'berhasil' && <p>50 - {tulis(JUMLAH, 6)} = 6,728005.</p>}

      <aside className="v13-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Saldo perp 50 dan 40 angka buatan.</li>
          <li>+34 ms dan +370 ms berasal dari satu aksi lain. +483 ms dan galatnya dari aksi gagal yang nyata, yang waktu antreannya tidak dicatat. Jadi +34 ms di jalur gagal dipinjam.</li>
          <li>Docs hanya menjanjikan "up to a few seconds". Jadi langkah 5 bisa jatuh sebelum langkah 4.</li>
        </ul>
      </aside>
    </section>
  );
}
