import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import {
  cobaMisi, garisWaktu, HARI, MISI, tercepat, total, tulisJam, tulisLama, VALIDATOR,
  type Aksi, type IdMisi, type Rentang, type State, type Validator,
} from './staking';
import './visual.css';

const IDS = [1, 2, 3, 4] as const;
type Panah = 'cabut' | 'delegasikan' | 'tarik' | 'menunggu' | 'setor';
/** Perpindahan HYPE terakhir. `ke` naik setiap aksi, supaya gerakannya diputar lagi. */
interface Gerak { panah?: Panah; n: number; ke: number }
interface Kabar { pesan: string; ditolak?: true }

export default function KeluarStaking() {
  const uid = useId();
  const [id, setId] = useState<IdMisi>(1);
  const [tebakan, setTebakan] = useState('');
  const [isian, setIsian] = useState(String(MISI[1].isian));
  const [v, setV] = useState<Validator>('A');
  const [riwayat, setRiwayat] = useState<State[]>([MISI[1].awal]);
  const [kabar, setKabar] = useState<Kabar>();
  const [gerak, setGerak] = useState<Gerak>({ n: 0, ke: 0 });
  const [pernahPenuh, setPernahPenuh] = useState(false);
  /** Misi 2 lewat A pernah selesai, jadi pertanyaan lanjutannya terbuka. */
  const [lanjutan, setLanjutan] = useState(false);

  const m = MISI[id];
  const s = riwayat.at(-1)!;
  const sampai = riwayat.find(m.tercapai);
  const cepat = tercepat(id, riwayat);
  const mulai = riwayat.length > 1;

  function ulangi(baru = id) {
    setId(baru);
    // Misi yang sudah selesai boleh diulang dengan tebakan lama. Pertanyaan misi 2 berubah, jadi harus ditebak lagi.
    if (baru !== id || baru === 2 || !sampai) setTebakan('');
    setIsian(String(MISI[baru].isian));
    setV('A');
    setRiwayat([MISI[baru].awal]);
    setKabar(undefined);
    setGerak({ n: 0, ke: 0 });
    setPernahPenuh(false);
  }

  function lakukan(a: Aksi) {
    if (!tebakan) return setKabar({ pesan: 'Pilih tebakanmu dulu. Setelah itu semua tombol aktif.', ditolak: true });
    const h = cobaMisi(id, riwayat, a, lanjutan);
    setKabar(h);
    if (h.ditolak) {
      if (a.jenis === 'tarik' && a.n > 0 && a.n <= s.staking) setPernahPenuh(true); // satu-satunya alasan yang tersisa
      return setGerak({ n: 0, ke: gerak.ke + 1 });
    }
    if (h.state === s) return;
    const baru = [...riwayat, h.state];
    setRiwayat(baru);
    if (id === 2 && m.tercapai(h.state) && baru[1].delegasi.B === null) setLanjutan(true);
    const waktu = a.jenis === 'maju' || a.jenis === 'lompat';
    const masuk = h.state.spot - s.spot;
    setGerak({ panah: waktu ? (masuk ? 'menunggu' : undefined) : a.jenis, n: waktu ? masuk : a.n, ke: gerak.ke + 1 });
  }
  const n = /^\s*-?\d+\s*$/.test(isian) ? Number(isian) : NaN;
  const tombol = (nama: string, a: Aksi, kelas?: string) => (
    <button className={kelas} aria-disabled={!tebakan} onClick={() => lakukan(a)}>{nama}</button>
  );

  const tepat = id === 4 ? tebakan === 'ditolak' : tebakan === tulisLama(cepat);
  const putusan = !sampai ? '' : [
    id === 4 && !pernahPenuh ? 'Tebakanmu belum diperiksa. Tekan "Ulangi", lalu tarik 10 dan 50.' : `Tebakanmu ${tepat ? 'tepat' : 'belum tepat'}${id === 4 ? ': penarikan kedua ditolak' : ''}.`,
    sampai.jam > cepat ? `Jalurmu belum yang tercepat. ${id === 3 ? 'Pindah validator tidak perlu ke spot, dan tidak perlu menunggu. Tekan "Ulangi".' : 'Cari di garis waktu kapan HYPE hanya diam, lalu tekan "Ulangi".'}` : 'Jalurmu sudah yang tercepat.',
    id === 2 && riwayat[1].delegasi.B === null && 'Berikutnya, ulangi dengan mendelegasikan 10 itu ke B. Apa yang berubah?',
  ].filter(Boolean).join(' ');

  const semua = total(s);
  const batang = (jumlah: number, kelas = '') => <span className={`ks-batang ${kelas}`} aria-hidden="true" style={{ '--isi': jumlah / semua, '--petak': 10 / semua } as CSSProperties}><i /></span>;
  const diAntrean = s.antrean.reduce((t, p) => t + p.jumlah, 0);
  const panah = (nama: Panah, tulisan: string) => (
    <span className={`ks-panah ks-ke-${nama} ${gerak.panah === nama ? 'ks-baru' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 40 12" width="40" height="12"><path d="M1 6H37M31 1l6 5-6 5" /></svg>
      <span>{tulisan}</span>
      <b key={gerak.ke}>{gerak.panah === nama && gerak.n}</b>
    </span>
  );

  return (
    <section className="st-akar" aria-label="Simulasi keluar dari staking">
      <div className="ks-isi">
        <div className="ks-misi">
          <fieldset>
            <legend>Misi</legend>
            {IDS.map((x) => <label key={x}><input type="radio" name={`${uid}m`} checked={x === id} onChange={() => ulangi(x)} /> {x}. {MISI[x].nama}</label>)}
          </fieldset>
          <p className="ks-cerita">
            {m.cerita}
            {id === 2 && <b> Mulai dengan mendelegasikan 10 itu ke {lanjutan ? 'B' : 'A'}.</b>}
          </p>
          <fieldset className="st-tebak" disabled={mulai} aria-describedby={`${uid}t`}>
            <legend>Tebak dulu. {m.tanya}</legend>
            {m.pilihan.map((p) => <label key={p}><input type="radio" name={`${uid}t`} checked={p === tebakan} onChange={() => { setTebakan(p); setKabar(undefined); }} /> {p}</label>)}
            <small id={`${uid}t`}>{mulai ? 'Tebakan tidak bisa diganti selama misi berjalan.' : tebakan ? 'Sekarang semua tombol aktif.' : 'Tombol di bawah aktif setelah kamu memilih.'}</small>
          </fieldset>
        </div>

        <div className="ks-kendali">
          <div className="ks-baris">
            <label>Jumlah HYPE <input type="text" inputMode="numeric" autoComplete="off" value={isian} onChange={(e) => setIsian(e.target.value)} /></label>
            <fieldset>
              <legend>Validator</legend>
              {VALIDATOR.map((x) => <label key={x}><input type="radio" name={`${uid}v`} checked={x === v} onChange={() => setV(x)} /> {x}</label>)}
            </fieldset>
          </div>
          <div className="ks-baris" role="group" aria-label="Aksi staking">
            {tombol('Setor', { jenis: 'setor', n }, 'st-utama')}
            {tombol('Delegasikan', { jenis: 'delegasikan', n, v }, 'st-utama')}
            {tombol('Cabut', { jenis: 'cabut', n, v }, 'st-utama')}
            {tombol('Tarik', { jenis: 'tarik', n }, 'st-utama')}
          </div>
          <div className="ks-baris" role="group" aria-label="Majukan waktu">
            {tombol('+1 jam', { jenis: 'maju', jam: 1 })}
            {tombol('+1 hari', { jenis: 'maju', jam: HARI })}
            <button onClick={() => ulangi()}>Ulangi</button>
            {tombol('Lompat ke kejadian berikutnya', { jenis: 'lompat' })}
          </div>
          <p className={`ks-kabar ${kabar?.ditolak ? 'ks-ditolak' : ''}`}>
            {kabar?.ditolak && <b>{tebakan ? 'Ditolak. ' : 'Belum bisa. '}</b>}
            {kabar?.pesan ?? `Sekarang ${tulisJam(s.jam)}.`}
            {sampai && s === sampai && !kabar?.ditolak && <b> Target tercapai: jalurmu {tulisLama(sampai.jam)}, tercepat {tulisLama(cepat)}.</b>}
          </p>
        </div>
        <p className="st-sr" aria-live="polite">
          {kabar && `${kabar.ditolak ? 'Ditolak. ' : ''}${kabar.pesan} `}
          {sampai && s === sampai && !kabar?.ditolak && `Target tercapai. Tebakanmu ${tebakan}. Jalurmu ${tulisLama(sampai.jam)}. Tercepat ${tulisLama(cepat)}. ${putusan}`}
        </p>

        <div className="ks-gambar">
          <div className={`ks-hasil ${sampai ? 'ks-tercapai' : ''}`}>
            <p><b>Target: {m.target}.</b> {sampai ? `✓ Tercapai ${tulisJam(sampai.jam)}.` : 'Belum tercapai.'}</p>
            <dl>
              <div><dt>Tebakanmu</dt><dd>{tebakan || '...'}</dd></div>
              <div><dt>Jalurmu</dt><dd>{sampai ? tulisLama(sampai.jam) : '...'}</dd></div>
              <div><dt>Tercepat</dt><dd>{sampai ? tulisLama(cepat) : '...'}</dd></div>
            </dl>
            <p className="ks-putusan">{putusan}</p>
          </div>

          <div className="ks-tempat">
            <Kotak nama="Delegasi" tanda={[true, false, true]}>
              {VALIDATOR.map((x) => {
                const d = s.delegasi[x];
                const terkunci = d && d.terkunciSampai > s.jam;
                return (
                  <div key={x} className="ks-jumlah">
                    <span>{x}</span><b>{d?.jumlah ?? 0}</b>
                    {batang(d?.jumlah ?? 0, terkunci ? 'ks-terkunci' : '')}
                    <small>{terkunci ? <><Gembok /> Terkunci sampai {tulisJam(d.terkunciSampai)}</> : d ? 'Kunci sudah berakhir' : 'Kosong'}</small>
                  </div>
                );
              })}
            </Kotak>
            <div className="ks-antara">{panah('cabut', 'Cabut')}{panah('delegasikan', 'Delegasikan')}</div>
            <Kotak nama="Akun staking" tanda={[false, false, false]}>
              <div className="ks-jumlah"><span>HYPE</span><b>{s.staking}</b>{batang(s.staking, 'ks-diam')}<small>{s.staking ? 'Diam di sini' : 'Kosong'}</small></div>
            </Kotak>
            <div className="ks-antara">{panah('tarik', 'Tarik')}</div>
            <Kotak nama="Antrean tarik" tanda={[false, false, false]}>
              <div className="ks-jumlah">
                <span>HYPE</span><b>{diAntrean}</b>{batang(diAntrean, 'ks-antre')}
                <small>{s.antrean.length ? `Terdekat selesai ${tulisJam(Math.min(...s.antrean.map((p) => p.selesai)))}` : 'Kosong'}</small>
              </div>
            </Kotak>
            <div className="ks-antara">{panah('menunggu', 'Menunggu')}</div>
            <Kotak nama="Spot" tanda={[false, true, false]}>
              <div className="ks-jumlah"><span>HYPE</span><b>{s.spot}</b>{batang(s.spot, 'ks-spot')}<small>{s.spot ? 'Siap dipakai' : 'Kosong'}</small></div>
            </Kotak>
            <div className="ks-setor">{panah('setor', 'Setor')}</div>
          </div>

          <GarisWaktu riwayat={riwayat} />
        </div>
      </div>

      <aside className="st-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Reward, harga HYPE, dan validator yang berhenti bekerja tidak dihitung.</li>
          <li>Penarikan selesai tepat pada jamnya. Di chain ada tambahan sekitar satu detik.</li>
          <li>Bobot suara asli baru berubah di pergantian epoch, sekitar 90 menit.</li>
          {/* Catatan ini menjawab tebakan misi 2. */}
          <li>{lanjutan
            ? 'Menambah delegasi mengunci ulang seluruh delegasi di validator itu. Ini terlihat dari API, yang hanya menyimpan satu waktu kunci per validator, dan tidak tertulis di docs.'
            : 'Satu catatan lagi terbuka setelah misi 2 selesai.'}</li>
        </ul>
      </aside>
    </section>
  );
}

const Gembok = () => <svg className="ks-gembok" viewBox="0 0 12 14" width="10" height="12" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2" /><rect x="1" y="6" width="10" height="7" /></svg>;

const TANDA = ['dapat reward', 'bisa dijual', 'ikut suara'];
function Kotak({ nama, tanda, children }: { nama: string; tanda: boolean[]; children: ReactNode }) {
  return (
    <section className="ks-kotak" aria-label={nama}>
      <h3>{nama}</h3>
      {children}
      <ul>{TANDA.map((t, i) => <li key={t} className={tanda[i] ? 'ks-ya' : 'ks-tidak'}><span aria-hidden="true">{tanda[i] ? '✓' : '✕'}</span><span className="st-sr">{tanda[i] ? 'ya: ' : 'tidak: '}</span> {t}</li>)}</ul>
    </section>
  );
}

function GarisWaktu({ riwayat }: { riwayat: State[] }) {
  const { jam } = riwayat.at(-1)!;
  const g = garisWaktu(riwayat);
  const akhir = Math.max(jam, ...[...g.kunci.A, ...g.kunci.B, ...g.tarik].map((r) => r.sampai));
  // 15 hari cukup untuk semua jalur di brief. Lebih dari itu, garisnya memanjang seminggu demi seminggu.
  let hari = 15;
  while (hari * HARI <= akhir) hari += 7;
  const pada = (j: number) => `${(j / (hari * HARI)) * 100}%`;
  const minggu = Math.ceil(hari / 7);
  const loncat = Math.ceil(minggu / 4);

  const isi = (r: Rentang, kelas: string, tulisan: string, rinci = '') => {
    const lebar = (r.sampai - r.dari) / (hari * HARI);
    const luar = lebar < 0.36 && r.sampai / (hari * HARI) < 0.6;
    return (
      <span key={r.dari + kelas + r.sampai} className={`ks-rentang ${kelas}`} style={{ left: pada(r.dari), width: pada(r.sampai - r.dari), '--lewat': Math.min(1, Math.max(0, (jam - r.dari) / (r.sampai - r.dari))) } as CSSProperties}>
        <b className={luar ? 'ks-luar' : ''}>{tulisan}<span>{rinci}</span></b>
      </span>
    );
  };
  const kunci = (v: Validator) => g.kunci[v].map((r) => isi(r, 'ks-r-kunci', String(r.jumlah), `, terkunci sampai ${tulisJam(r.sampai)}`));

  return (
    <div className="ks-waktu">
      <h3>Garis waktu</h3>
      <div className="ks-jalur" style={{ '--hari': hari } as CSSProperties}>
        <div className="ks-skala" aria-hidden="true">
          {Array.from({ length: Math.ceil(minggu / loncat) }, (_, i) => i * loncat * 7).map((h) => <span key={h} style={{ left: pada(h * HARI) }}>Hari {h + 1}</span>)}
        </div>
        {VALIDATOR.map((v) => <div key={v}><span>Kunci {v}</span><p>{kunci(v)}</p></div>)}
        <div><span>Diam di staking</span><p>{g.diam.map((r) => isi(r, 'ks-r-diam', String(r.jumlah), ` diam ${tulisLama(r.sampai - r.dari)}`))}</p></div>
        <div className="ks-j-tarik">
          <span>Antrean tarik</span>
          {/* Baris dipakai lagi setelah penarikannya selesai, jadi tingginya tidak pernah berubah. */}
          <div>{susun(g.tarik).map((baris, i) => <p key={i}>{baris.map((r) => isi(r, 'ks-r-tarik', String(r.jumlah), `, selesai ${tulisJam(r.sampai)}`))}</p>)}</div>
        </div>
        <div className="ks-kini" aria-hidden="true"><i style={{ left: pada(jam) }} className={jam / (hari * HARI) > 0.49 ? 'ks-kiri' : ''}><b>{tulisJam(jam)}</b></i></div>
      </div>
    </div>
  );
}

/** Bagi penarikan ke lima baris tanpa tumpang tindih. Antrean berisi paling banyak lima, jadi selalu ada baris kosong. */
function susun(tarik: Rentang[]): Rentang[][] {
  const baris: Rentang[][] = [[], [], [], [], []];
  for (const r of tarik) (baris.find((b) => !b.length || b.at(-1)!.sampai <= r.dari) ?? baris[4]).push(r);
  return baris;
}
