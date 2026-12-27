import { useId, useState } from 'react';
import Tebak from '../../13-tulis-ke-hypercore/visual/Tebak';
import { hitung, LAYAR, padaDetik, SKENARIO, type Layar, type Skenario } from './siapa';
import './visual.css';

const PILIHAN = [
  { teks: 'Berhasil', kabar: 'Tepat. Receipt di detik 5,5 berstatus success, jadi layar C menulis "Berhasil". HyperCore menolak aksinya di detik 8,0, dan layar ini tidak pernah bertanya.' },
  { teks: 'Gagal', kabar: 'Belum tepat. Receipt tidak memuat hasil HyperCore. Statusnya success, jadi layar C menulis "Berhasil".' },
  { teks: 'Menunggu HyperCore', kabar: 'Belum tepat. Itu yang dilakukan layar D. Layar C berhenti di receipt dan menulis "Berhasil".' },
];

const tulis = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

interface Keadaan {
  skenario: Skenario;
  layar: Layar;
  menyerah: boolean;
  t: number;
  tebakan?: number;
}

export function SiapaTahuApa() {
  const [k, setK] = useState<Keadaan>({ skenario: 'core', layar: 'C', menyerah: false, t: 10 });
  return <Tampilan {...k} ubah={(baru) => setK((lama) => ({ ...lama, ...baru }))} />;
}

export function Tampilan({ skenario, layar, menyerah, t, tebakan, ubah }: Keadaan & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  return (
    <section className="v15-akar" aria-label="Siapa tahu apa">
      <p>
        Pengguna mengklik Setor di detik 0. Aksinya lewat CoreWriter: transaksinya masuk blok di detik 5,0, receipt berstatus <code>success</code> datang di detik 5,5, lalu HyperCore menolak aksinya di detik 8,0.
        Layar C membaca status receipt dan transaksi penggantinya, tanpa menunggu HyperCore.
      </p>
      <Tebak tanya="Kata apa yang tertulis di layar C pada detik ke-10?" pilihan={PILIHAN} terkunci={tebakan} onKunci={(i) => ubah({ tebakan: i })} />
      {tebakan === undefined ? (
        <p><small>Garis waktu, skenario lain, dan layar lain terbuka sesudah tebakan dikunci.</small></p>
      ) : (
        <>
          <fieldset>
            <legend>Skenario</legend>
            {(Object.keys(SKENARIO) as Skenario[]).map((s) => (
              <label key={s}>
                <input type="radio" name={`${uid}s`} checked={skenario === s} onChange={() => ubah({ skenario: s, t: Math.min(t, SKENARIO[s].sumbu) })} /> {SKENARIO[s].nama}
              </label>
            ))}
          </fieldset>
          <fieldset className="v15-layar">
            <legend>Aturan layar</legend>
            {(Object.keys(LAYAR) as Layar[]).map((l) => (
              <label key={l}>
                <input type="radio" name={`${uid}l`} checked={layar === l} onChange={() => ubah({ layar: l })} />
                <span><strong>{l}:</strong> {LAYAR[l]}</span>
              </label>
            ))}
          </fieldset>
          <label className="v15-serah">
            <input type="checkbox" checked={menyerah && layar !== 'A'} disabled={layar === 'A'} onChange={(e) => ubah({ menyerah: e.target.checked })} />
            <span>Menyerah sesudah 30 detik, dihitung dari hash{layar === 'A' && ' (tidak berlaku untuk A)'}</span>
          </label>
          <Garis skenario={skenario} layar={layar} menyerah={menyerah} t={t} ubah={ubah} />
        </>
      )}
      <aside className="v15-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Semua waktu karangan. Halaman menanyakan receipt sekali per detik.</li>
          <li>Jeda HyperCore dibuat 3 detik. Docs hanya menyebut sampai beberapa detik.</li>
          <li>Transaksi yang dibatalkan tertahan karena biayanya terlalu rendah.</li>
          <li>Penolakan di dompet tidak digambarkan, karena sudah dilatih di Lab 1.</li>
        </ul>
      </aside>
    </section>
  );
}

function Garis({ skenario, layar, menyerah, t, ubah }: Omit<Keadaan, 'tebakan'> & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  const h = hitung(skenario, layar, menyerah);
  const kini = padaDetik(h, skenario, t);
  const persen = (d: number) => `${(d / h.sumbu) * 100}%`;
  const kata = kini.layar ? `"${kini.layar}"` : 'belum ada kata';
  const { sesat } = h;

  // Tiap lajur: nama, yang diketahui pada detik t, dan kejadiannya.
  const lajur: [string, string, [number, string][]][] = [
    ['Dompet', kini.dompet, [[h.hash, 'hash']]],
    ['Blok EVM', kini.blok, [[h.blok, 'masuk blok']]],
    ['HyperCore', kini.core, h.core === undefined ? [] : [[h.core, 'menolak aksi']]],
    ['Layar', kata, h.kabar.map((k) => [k.detik, `"${k.kata}"`])],
  ];

  return (
    <>
      <div className="v15-geser">
        <label htmlFor={uid}>Detik ke-{tulis(t)} sejak klik</label>
        <input id={uid} type="range" min={0} max={h.sumbu} step={0.1} value={t} aria-valuetext={`detik ${tulis(t)}`} onChange={(e) => ubah({ t: Number(e.target.value) })} />
      </div>
      <ol className="v15-garis">
        {lajur.map(([nama, tahu, kejadian]) => (
          <li key={nama} className={nama === 'Layar' && kini.sesat ? 'v15-kini-sesat' : undefined}>
            <p><strong className="v15-nama">{nama}</strong> <span className={nama === 'Layar' ? 'v15-kata' : undefined}>{tahu}</span>{nama === 'Layar' && kini.sesat && <strong className="v15-tanda"> menyesatkan</strong>}</p>
            <div className="v15-rel" aria-hidden="true">
              {nama === 'Layar' && sesat && <span className="v15-arsir" style={{ left: persen(sesat.dari), width: persen(sesat.sampai - sesat.dari) }} />}
              {kejadian.map(([d]) => <span key={d} className={d <= t ? 'v15-titik v15-sudah' : 'v15-titik'} style={{ left: persen(d) }} />)}
              <span className="v15-jarum" style={{ left: persen(t) }} />
            </div>
            <p><small>
              {kejadian.length ? kejadian.map(([d, apa]) => `${tulis(d)}: ${apa}`).join('; ') : 'tidak ada kejadian'}
              {nama === 'Layar' && sesat && `. Arsir: menyesatkan dari ${tulis(sesat.dari)} sampai ${sesat.lama === undefined ? 'akhir' : tulis(sesat.sampai)}`}
            </small></p>
          </li>
        ))}
      </ol>
      <div className="v15-sumbu" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <span key={i}>{(h.sumbu / 3) * i} dtk</span>)}
      </div>
      <div role="status" aria-atomic="true" className={sesat ? 'v15-ringkas v15-buruk' : 'v15-ringkas'}>
        <p className="v15-suara">Pada detik {tulis(t)} layar menampilkan {kata}{kini.sesat && ', dan itu menyesatkan'}.</p>
        <p>
          <strong>
            {!sesat ? 'Layar ini tidak menyesatkan.'
              : sesat.lama === undefined ? `Layar ini menyesatkan sejak detik ${tulis(sesat.dari)} sampai akhir.`
              : `Layar ini menyesatkan selama ${tulis(sesat.lama)} detik.`}
          </strong>{' '}
          Kata akhirnya "{h.kata}", muncul di detik {tulis(h.muncul)}.
        </p>
        {h.menyerahKena && <p>Pengguna yang mengirim ulang di sini bisa menyetor dua kali.</p>}
      </div>
    </>
  );
}
