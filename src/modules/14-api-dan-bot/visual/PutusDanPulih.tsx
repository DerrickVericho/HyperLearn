import { useId, useState } from 'react';
import Tebak from '../../13-tulis-ke-hypercore/visual/Tebak';
import { hitung, LAMA, SNAPSHOT, TERSIMPAN, type Sakelar } from './putus';
import './visual.css';

const PILIHAN = [
  { teks: '0 fill', kabar: 'Belum tepat. Docs menyebut data yang terlewat ada di snapshot, tetapi snapshot hanya membawa 30 fill terakhir. Dari 90 yang terlewat, 60 hilang.' },
  { teks: '30 fill', kabar: 'Belum tepat. 30 adalah jumlah yang dibawa snapshot, bukan yang hilang. Dari 90 yang terlewat, 60 hilang.' },
  { teks: '60 fill', kabar: 'Tepat. 90 fill terlewat, snapshot membawa 30 yang terakhir, jadi 60 hilang.' },
  { teks: '90 fill', kabar: 'Belum tepat. Snapshot membawa 30 fill terakhir kembali, jadi yang hilang 60.' },
];
const SAKELAR = [
  ['isi', 'Isi celah lewat REST'],
  ['saring', 'Saring yang kembar'],
  ['halaman', 'Minta halaman berikutnya'],
] as const;

const tulis = (n: number) => n.toLocaleString('id-ID');

interface Keadaan extends Sakelar {
  d: number;
  tebakan?: number;
}

export default function PutusDanPulih() {
  const [k, setK] = useState<Keadaan>({ d: 90, isi: false, saring: false, halaman: false });
  return <Tampilan {...k} ubah={(baru) => setK((lama) => ({ ...lama, ...baru }))} />;
}

export function Tampilan({ d, tebakan, isi, saring, halaman, ubah }: Keadaan & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  const terkunci = tebakan === undefined;
  const h = terkunci ? undefined : hitung(d, { isi, saring, halaman });
  const nyala = { isi, saring, halaman };

  return (
    <section className="v14-akar" aria-label="Putus dan pulih">
      <p>Contoh buatan: satu fill per detik. Klien sudah menyimpan {TERSIMPAN} fill, lalu sambungannya putus. Saat tersambung lagi, snapshot membawa {SNAPSHOT} fill terakhir.</p>

      <Tebak tanya="Putus 90 detik, dan klien tidak mengisi celah. Berapa fill yang hilang?" pilihan={PILIHAN} terkunci={tebakan} onKunci={(i) => ubah({ tebakan: i })} />

      <fieldset>
        <legend>Lama putus</legend>
        {LAMA.map((l) => (
          <label key={l}>
            <input type="radio" name={`${uid}d`} checked={d === l} disabled={terkunci} onChange={() => ubah({ d: l })} /> {tulis(l)} detik
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Yang dilakukan klien</legend>
        {SAKELAR.map(([id, label]) => (
          <label key={id}>
            <input type="checkbox" checked={nyala[id]} disabled={terkunci} onChange={(e) => ubah({ [id]: e.target.checked })} /> {label}
          </label>
        ))}
      </fieldset>
      {terkunci && <p><small>Pilihan lain terbuka sesudah tebakan dikunci.</small></p>}

      {h && (
        <>
          {!isi && halaman && <p><small>Halaman berikutnya hanya berarti kalau celah diisi lewat REST.</small></p>}
          <Garis blok={h.blok} saring={saring} />
          {h.halaman.length > 0 && (
            <ul className="v14-halaman">
              {h.halaman.map((p, i) => (
                <li key={i}>Halaman {i + 1}: detik {tulis(p.dari)} sampai {tulis(p.sampai)}, {tulis(p.baris)} baris</li>
              ))}
            </ul>
          )}
          <dl className="v14-angka" role="status" aria-atomic="true">
            <div><dt>Fill selama putus</dt><dd>{tulis(h.terlewat)}</dd></div>
            <div className={h.hilang ? 'v14-buruk' : undefined}><dt>Hilang permanen</dt><dd>{tulis(h.hilang)}</dd></div>
            <div className={h.ganda ? 'v14-buruk' : undefined}><dt>Terhitung ganda</dt><dd>{tulis(h.ganda)}</dd></div>
            <div><dt>Halaman REST</dt><dd>{h.halaman.length}</dd></div>
          </dl>
        </>
      )}

      <aside className="v14-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Laju fill tetap satu per detik, dan tidak ada dua fill di milidetik yang sama.</li>
          <li>Sambungan pulih seketika, dan pengisian celah tidak pernah gagal. Lab 2 menguji keduanya, juga fill di milidetik yang sama.</li>
          <li>Snapshot berisi {SNAPSHOT} fill adalah hasil pengamatan, bukan janji docs.</li>
        </ul>
      </aside>
    </section>
  );
}

function Garis({ blok, saring }: { blok: ReturnType<typeof hitung>['blok']; saring: boolean }) {
  const lajur = [
    ['Fill di server', (b: (typeof blok)[number]) => ({ teks: `${tulis(b.jumlah)} fill`, ada: true, hilang: b.hilang })],
    ['Diterima lewat websocket', (b: (typeof blok)[number]) => ({ teks: b.websocket ? tulis(b.websocket) : 'tidak ada', ada: b.websocket > 0, hilang: 0 })],
    ['Diambil lewat userFillsByTime', (b: (typeof blok)[number]) => ({ teks: b.rest ? tulis(b.rest) : 'tidak ada', ada: b.rest > 0, hilang: 0 })],
  ] as const;
  const kolom = { gridTemplateColumns: `repeat(${blok.length}, minmax(0, 1fr))` };
  const detik = (b: (typeof blok)[number]) => (b.dari === b.sampai ? `detik ${tulis(b.dari)}` : `detik ${tulis(b.dari)} sampai ${tulis(b.sampai)}`);
  return (
    <div className="v14-garis">
      <p><small>Waktu berjalan ke kanan. Lebar kotak tidak sebanding dengan lamanya. Detik 0 adalah fill terakhir sebelum putus. Kolom berarsir: sambungan putus.{!saring && ' Angka di dua lajur terbawah bisa memuat fill yang sama.'}</small></p>
      <ol className="v14-kolom" style={kolom} aria-hidden="true">
        {blok.map((b) => (
          <li key={b.dari} className={b.putus ? 'v14-putus' : undefined}>{detik(b)}{b.putus && <strong> putus</strong>}</li>
        ))}
      </ol>
      {lajur.map(([nama, sel]) => (
        <div key={nama}>
          <h4>{nama}</h4>
          <ol className="v14-kolom" style={kolom}>
            {blok.map((b) => {
              const s = sel(b);
              return (
                <li key={b.dari} className={[b.putus && 'v14-putus', !s.ada && 'v14-kosong', s.hilang && 'v14-hilang', s.ada && nama !== 'Fill di server' && 'v14-isi'].filter(Boolean).join(' ') || undefined}>
                  <span className="v14-suara">{detik(b)}{b.putus && ', sambungan putus'}: </span>
                  <span>{s.teks}</span>
                  {s.hilang > 0 && <strong> hilang {tulis(s.hilang)}</strong>}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
