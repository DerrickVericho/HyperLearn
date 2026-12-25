import { useState, type CSSProperties, type ReactNode } from 'react';
import { cekUkuran } from './book';
import { Isian, Penyederhanaan, Pilihan } from './kontrol';
import {
  buka, hargaBatas, hitung, kirimLikuidasi, NILAI_MAKS, RATE, RATE_BACKSTOP, SKENARIO,
  type Arah, type HasilLikuidasi, type Hitungan, type Posisi, type Status,
} from './likuidasi';
import './visual.css';

/** Titik untuk desimal, spasi sempit untuk ribuan, supaya delapan ribu tidak terbaca sebagai 8.000. */
const tulis = (x: number, maks = 2, min = maks) =>
  x.toLocaleString('en-US', { minimumFractionDigits: min, maximumFractionDigits: maks }).replace(/^-(?=[0.]*$)/, '').replaceAll(',', '\u202f');
const persen = (x: number) => `${Math.min(1, Math.max(0, x)) * 100}%`;

const STATUS: Record<Status, { nama: string; isi: string }> = {
  aman: { nama: 'Aman', isi: 'Equity masih di atas maintenance margin. Posisi tetap terbuka.' },
  book: { nama: 'Likuidasi lewat book', isi: 'Equity di bawah maintenance margin. Market order dikirim ke book, dan sisa margin tetap milik trader.' },
  backstop: { nama: 'Backstop', isi: 'Equity di bawah 2/3 maintenance margin. Posisi dan margin isolated pindah ke liquidator vault. Trader menerima 0 dari posisi ini.' },
  adl: { nama: 'ADL', isi: 'Equity negatif, jadi margin tidak cukup menutup rugi. Posisi lawan yang untung ditutup paksa, pada mark price terakhir sebelum equity menjadi negatif.' },
};

interface Input { arah: Arah; leverage: number; entry: string; ukuran: string }
const AWAL: Input = { arah: 1, leverage: 10, entry: '100', ukuran: '10' };

/** Posisi dari isian, atau pesan kalau isiannya di luar lingkup simulasi. */
function baca(i: Input): Posisi | string {
  const entry = /^\d+(\.\d+)?$/.test(i.entry.trim()) ? Number(i.entry) : 0;
  if (!(entry > 0)) return 'Entry harus angka positif. Pakai titik untuk desimal.';
  const u = cekUkuran(i.ukuran);
  if (u.tolak) return u.tolak.pesan;
  if ((entry * u.nilai) / 100 > NILAI_MAKS) return 'Nilai posisi di simulasi ini maksimal 5 juta USDC, supaya tidak melewati batas margin tier 20 juta saat mark naik.';
  return buka(i.arah, entry, u.nilai / 100, i.leverage);
}
/** Entry 100 memakai langkah 0.5, entry 10 memakai 0.05. Langkah lebih kecil membuat sebagian harga terlewat saat digeser dengan mouse. */
const langkahMark = (entry: number) => (5 * 10 ** Math.floor(Math.log10(entry / 5))) / 100;
const rapikan = (x: number) => Number(x.toPrecision(12));

export default function Likuidasi() {
  const [input, setInput] = useState(AWAL);
  /** Posisi saat dibuka, dipakai untuk rentang skala. */
  const [awal, setAwal] = useState(() => baca(AWAL) as Posisi);
  const [posisi, setPosisi] = useState(awal);
  const [mark, setMark] = useState(100);
  const [slippage, setSlippage] = useState(0.5);
  const [porsi, setPorsi] = useState(100);
  const [terakhir, setTerakhir] = useState<HasilLikuidasi & { h: Hitungan }>();
  const cek = baca(input);

  function pasang(i: Input, markBaru?: number) {
    setInput(i);
    const p = baca(i);
    if (typeof p === 'string') return;
    setAwal(p);
    setPosisi(p);
    setTerakhir(undefined);
    setMark(markBaru ?? (p.entry === posisi.entry ? mark : p.entry));
  }

  const { arah, entry, ukuran } = posisi;
  const h = hitung(posisi, mark);
  const tutup = ukuran === 0;
  const rugi = tutup && posisi.margin < 0;
  const bisaKirim = !tutup && h.status === 'book';
  const step = langkahMark(entry);
  const min = rapikan(Math.ceil((0.4 * entry) / step - 1e-9) * step);

  function kirim() {
    const r = kirimLikuidasi(posisi, mark, slippage / 100, porsi / 100);
    setPosisi(r.posisi);
    setTerakhir({ ...r, h: hitung(r.posisi, mark) });
  }

  return (
    <section className="lq-akar" aria-label="Simulasi likuidasi">
      <div className="ob-tombol ob-skenario" role="group" aria-label="Skenario likuidasi">
        <span>Skenario</span>
        {SKENARIO.map((s) => (
          <button key={s.nama} onClick={() => { pasang({ ...AWAL, ukuran: String(s.ukuran) }, s.mark); setSlippage(0.5); setPorsi(100); }}>{s.nama}</button>
        ))}
      </div>

      <div className="lq-input">
        <Pilihan label="Arah" nilai={input.arah} opsi={[[1, 'Long'], [-1, 'Short']]} ganti={(arah) => pasang({ ...input, arah })} />
        <Isian label="Entry" satuan="USDC" nilai={input.entry} ganti={(entry) => pasang({ ...input, entry })} />
        <Isian label="Ukuran" satuan="HYPE" nilai={input.ukuran} ganti={(ukuran) => pasang({ ...input, ukuran })} />
        <Geser label="Leverage" nilai={input.leverage} teks={`${input.leverage}x`} min={1} max={10} step={1} ganti={(leverage) => pasang({ ...input, leverage })} />
      </div>
      {typeof cek === 'string' && <p role="alert" className="ob-galat">{cek} Simulasi masih memakai posisi terakhir yang valid.</p>}

      <div className="lq-mark">
        <Geser label="Mark price" nilai={mark} teks={`${tulis(mark, 6, 2)} (${mark > entry ? '+' : ''}${tulis((mark / entry - 1) * 100, 1)}% dari entry)`}
          min={min} max={2 * entry} step={step} mati={tutup} ganti={(m) => setMark(rapikan(m))} />
        <JalurHarga posisi={posisi} min={min} maks={2 * entry} />
        <ul className="lq-legenda" aria-label="Arti warna">
          {(['aman', 'book', 'backstop', 'adl'] as const).map((s) => <li key={s}><i className={`lq-${s}`} />{STATUS[s].nama}</li>)}
        </ul>
      </div>

      <h3>Equity terhadap batasnya, dalam USDC</h3>
      <Skala awal={awal} h={h} tutup={tutup} />

      <div className="ob-dua">
        <div>
          <h3>Status: {tutup ? (rugi ? 'ADL' : 'posisi tertutup') : STATUS[h.status].nama}</h3>
          <div role="status">
            <p>{!tutup ? STATUS[h.status].isi : rugi ? STATUS.adl.isi : 'Seluruh posisi ditutup lewat book, dan sisa margin kembali ke trader.'}</p>
            {terakhir && <HasilOrder r={terakhir} />}
          </div>
          <div className="lq-kirim">
            <Geser label="Slippage" nilai={slippage} teks={`${tulis(slippage, 1)}%`} min={0} max={5} step={0.1} ganti={setSlippage} />
            <Geser label="Porsi terisi" nilai={porsi} teks={`${porsi}%`} min={0} max={100} step={1} ganti={setPorsi} />
          </div>
          <div className="ob-tombol">
            {/* aria-disabled supaya fokus tidak hilang setelah order terakhir dikirim */}
            <button className="ob-utama" aria-disabled={!bisaKirim} onClick={() => { if (bisaKirim) kirim(); }}>Kirim order likuidasi</button>
            <button aria-disabled={!posisi.cooldown || tutup} onClick={() => setPosisi({ ...posisi, cooldown: false })}>Lewati 30 detik</button>
            <button onClick={() => pasang(input)}>Ulangi posisi ini</button>
          </div>
          <p>
            {tutup ? 'Posisi sudah tidak ada. Ulangi untuk mencoba angka lain.'
              : !bisaKirim ? 'Order likuidasi hanya bisa dikirim saat statusnya likuidasi lewat book.'
              : posisi.cooldown ? 'Cooldown aktif, jadi order berikutnya untuk seluruh posisi.'
              : 'Atur slippage dan porsi terisi, tebak hasilnya, lalu kirim.'}
          </p>
        </div>
        <div>
          <h3>Angka posisi</h3>
          <table>
            <tbody>
              <Baris nama="Ukuran" nilai={`${tulis(ukuran, 2, 0)} HYPE`} />
              <Baris nama="Nilai posisi pada mark" nilai={`${tulis(h.notional)} USDC`} />
              <Baris nama="Margin isolated" nilai={`${tulis(tutup ? 0 : posisi.margin)} USDC`} />
              <Baris nama="Cooldown" nilai={posisi.cooldown && !tutup ? 'aktif' : 'tidak aktif'} />
            </tbody>
          </table>
          <h3>Batas saat harga {arah === 1 ? 'turun' : 'naik'}</h3>
          <table>
            <tbody>
              {([['Likuidasi', RATE], ['Backstop', RATE_BACKSTOP], ['Equity nol', 0]] as const).map(([nama, r]) => {
                const x = tutup ? null : hargaBatas(posisi, r);
                return <Baris key={nama} nama={nama} nilai={x === null ? 'tidak ada' : tulis(x, 6)} />;
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Penyederhanaan>
        <li>Hanya isolated, satu posisi, dan margin tier pertama, yaitu di bawah 20 juta USDC. Tanpa fee dan funding.</li>
        <li>Mark digeser langsung. Status dihitung dari mark saat itu, bukan dari jalur harganya.</li>
        <li>Setelah likuidasi sebagian, semua margin tersisa dianggap tetap di posisi. Docs hanya menulis sisa collateral tetap milik trader.</li>
        <li>Slippage dan porsi terisi dipilih manual, tidak dihitung dari simulasi order book.</li>
        <li>Pada status backstop, simulasi menganggap book tidak berhasil menutup posisi.</li>
      </Penyederhanaan>
    </section>
  );
}

const Baris = ({ nama, nilai }: { nama: string; nilai: string }) => <tr><th scope="row">{nama}</th><td>{nilai}</td></tr>;

function Geser({ label, nilai, teks, min, max, step, mati, ganti }: {
  label: string; nilai: number; teks: string; min: number; max: number; step: number; mati?: boolean; ganti: (v: number) => void;
}) {
  return (
    <label className="lq-geser">
      <span>{label} <b>{teks}</b></span>
      <input type="range" min={min} max={max} step={step} value={nilai} aria-label={label} aria-valuetext={teks} disabled={mati} onChange={(e) => ganti(Number(e.target.value))} />
    </label>
  );
}

const Zona = ({ s, dari, ke }: { s: Status; dari: number; ke: number }) =>
  ke > dari ? <div className={`lq-zona lq-${s}`} style={{ left: persen(dari), width: persen(ke - dari) }}><span>{STATUS[s].nama}</span></div> : null;

/** Pita di bawah slider: status posisi di setiap mark. */
function JalurHarga({ posisi, min, maks }: { posisi: Posisi; min: number; maks: number }) {
  if (posisi.ukuran === 0) return null;
  const di = (r: number) => Math.min(1, Math.max(0, ((hargaBatas(posisi, r) ?? 0) - min) / (maks - min)));
  const batas = [di(RATE), di(RATE_BACKSTOP), di(0)];
  const titik = posisi.arah === 1 ? [0, ...batas.reverse(), 1] : [0, ...batas, 1];
  const zona: Status[] = posisi.arah === 1 ? ['adl', 'backstop', 'book', 'aman'] : ['aman', 'book', 'backstop', 'adl'];
  return <div className="lq-jalur" aria-hidden="true">{zona.map((s, i) => <Zona key={s} s={s} dari={titik[i]} ke={titik[i + 1]} />)}</div>;
}

/** Equity dan dua batasnya pada satu skala. Rentangnya tetap sejak posisi dibuka, jadi yang bergerak hanya angkanya. */
function Skala({ awal, h, tutup }: { awal: Posisi; h: Hitungan; tutup: boolean }) {
  if (tutup) return <p>Posisi sudah tertutup, jadi tidak ada equity yang dibandingkan.</p>;
  const satuan = RATE * awal.ukuran * awal.entry;
  const kanan = Math.min(8, Math.max(3, (1.3 * awal.margin) / satuan)) * satuan;
  const di = (x: number) => (x + kanan / 3) / ((kanan * 4) / 3);
  const garis = (kelas: string, x: number, isi: ReactNode) => (
    <div className={`lq-garis ${kelas}`} style={{ '--x': Math.min(1, Math.max(0, di(x))) } as CSSProperties}><i /><span>{isi}</span></div>
  );
  const luar = di(h.equity) > 1 ? ', di luar skala ke kanan' : di(h.equity) < 0 ? ', di luar skala ke kiri' : '';
  return (
    <div className="lq-skala" role="img" aria-label={`Equity ${tulis(h.equity)}, maintenance margin ${tulis(h.maintenance)}, batas backstop ${tulis(h.backstop)} USDC`}>
      <div className="lq-pita">
        <Zona s="adl" dari={0} ke={di(0)} />
        <Zona s="backstop" dari={di(0)} ke={di(h.backstop)} />
        <Zona s="book" dari={di(h.backstop)} ke={di(h.maintenance)} />
        <Zona s="aman" dari={di(h.maintenance)} ke={1} />
      </div>
      {garis('lq-nol', 0, '0')}
      {garis('lq-batas', h.backstop, <>Batas backstop <b>{tulis(h.backstop)}</b></>)}
      {garis('lq-maintenance', h.maintenance, <>Maintenance margin <b>{tulis(h.maintenance)}</b></>)}
      {garis('lq-equity', h.equity, <>Equity <b>{tulis(h.equity)}</b>{luar}</>)}
    </div>
  );
}

function HasilOrder({ r }: { r: HasilLikuidasi & { h: Hitungan } }) {
  return (
    <div className="ob-hasil">
      <p>Order {r.sebagian ? '20% posisi' : 'seluruh posisi'}, {tulis(r.order, 2, 0)} HYPE. Terisi {tulis(r.terisi, 2, 0)} di {tulis(r.hargaFill, 4, 2)}.</p>
      {r.sisaMargin === undefined ? (
        <p>Tersisa {tulis(r.posisi.ukuran, 2, 0)} HYPE. Equity <b>{tulis(r.h.equity)}</b>, maintenance margin <b>{tulis(r.h.maintenance)}</b>.</p>
      ) : r.sisaMargin < 0 ? (
        <p>Margin kurang <b>{tulis(-r.sisaMargin)}</b> USDC. Trader menerima <b>0</b>.</p>
      ) : (
        <p>Trader menerima <b>{tulis(r.sisaMargin)}</b> USDC.</p>
      )}
    </div>
  );
}
