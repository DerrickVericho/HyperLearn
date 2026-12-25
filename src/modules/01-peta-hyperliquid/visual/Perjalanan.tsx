import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  AKSI, BARIS, BATAS, hasil, hitungSuara, keadaan, langkahTerjauh, NAMA_LANGKAH, penjelasan, STAKE, STATE_AWAL, TOTAL, VALIDATOR,
  type IdAksi, type Langkah, type Setelan,
} from './perjalanan';
import './visual.css';

const IDS = Object.keys(AKSI) as IdAksi[];
const LAMA_GERAK = 650; // sedikit lebih lama dari transisi 0.6s di visual.css
const SETELAN_AWAL: Setelan = { hidup: VALIDATOR, akun: true };
const kurangiGerak = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Perjalanan() {
  const uid = useId();
  const [id, setId] = useState<IdAksi>('beli');
  const [setelan, setSetelan] = useState<Setelan>(SETELAN_AWAL);
  /** Tujuan penanda. `tampil` menyusul setelah penanda tiba, supaya hasil tidak mendahului gerakannya. */
  const [i, setI] = useState(0);
  const [tampil, setTampil] = useState(0);
  const [putaran, setPutaran] = useState(0);

  useEffect(() => {
    if (i === tampil) return;
    const t = setTimeout(() => setTampil(i), kurangiGerak() ? 0 : LAMA_GERAK);
    return () => clearTimeout(t);
  }, [i, tampil]);

  function mulaiLagi(baru = id) {
    setId(baru);
    setI(0);
    setTampil(0);
    setPutaran(putaran + 1);
  }
  function kembali() {
    setI(i - 1);
    setTampil(i - 1);
  }

  const { langkah } = AKSI[id];
  const k = keadaan(id, tampil, setelan);
  const h = hasil(id, k);
  const sebelumnya = tampil ? keadaan(id, tampil - 1, setelan).state : STATE_AWAL;
  const committed = i >= langkah.indexOf('blok-l1');
  const akunTerkunci = i >= langkah.indexOf('blok-evm');
  const terakhir = i === langkah.length - 1;
  const terjauh = langkahTerjauh(id, setelan.hidup);
  const bolehMaju = i < terjauh;
  const lompatKe = Math.min(langkah.indexOf('blok-l1'), terjauh);
  const alasan = terakhir ? 'Perjalanan selesai. Tekan "Ulangi" atau pilih aksi lain.'
    : !bolehMaju ? '"Langkah berikutnya" nonaktif. Nyalakan validator lagi.'
    : i === 0 ? '"Kembali" nonaktif, karena ini langkah pertama.' : '';

  const nyalakan = (v: (typeof VALIDATOR)[number]) =>
    setSetelan({ ...setelan, hidup: VALIDATOR.filter((x) => (x === v ? !setelan.hidup.includes(x) : setelan.hidup.includes(x))) });
  const berubahDiSini = BARIS.filter((b) => b.nilai(k.state) !== b.nilai(sebelumnya)).map((b) => `${b.nama} menjadi ${b.nilai(k.state)} ${b.satuan}.`);

  return (
    <section className="pj-akar" aria-label="Simulasi perjalanan satu aksi">
      <fieldset className="pj-pilih">
        <legend>Pilih aksi</legend>
        {IDS.map((x) => (
          <label key={x}>
            <input type="radio" name={uid} checked={x === id} onChange={() => mulaiLagi(x)} />
            <span><b>{AKSI[x].nama}</b> {AKSI[x].rincian}</span>
          </label>
        ))}
      </fieldset>
      <p className="pj-tebak"><b>Tebak dulu.</b> {AKSI[id].tanya}</p>
      {id === 'kontrak' && (
        <p className="pj-akun">
          <label>
            <input type="checkbox" checked={setelan.akun} disabled={akunTerkunci} aria-describedby={`${uid}akun`} onChange={() => setSetelan({ ...setelan, akun: !setelan.akun })} />{' '}
            Kontrak punya akun di HyperCore
          </label>{' '}
          <small id={`${uid}akun`}>{akunTerkunci && 'Terkunci, karena blok HyperEVM sudah dibuat. Tekan "Ulangi" untuk mengubahnya.'}</small>
        </p>
      )}

      <div className="pj-panggung">
        <Peta key={putaran} id={id} i={i} tampil={tampil} tertahan={k.menunggu}>
          <fieldset className="pj-validator" disabled={committed} aria-describedby={`${uid}kunci`}>
            <legend>Validator yang hidup, dengan stake-nya</legend>
            <div className="pj-stake">
              {VALIDATOR.map((v) => (
                <label key={v} style={{ flexGrow: STAKE[v] }}>
                  <input type="checkbox" checked={setelan.hidup.includes(v)} onChange={() => nyalakan(v)} aria-label={`Validator ${v}, stake ${STAKE[v]}`} /> {v} {STAKE[v]}
                </label>
              ))}
            </div>
            <div className="pj-suara" aria-hidden="true" style={{ '--isi': hitungSuara(setelan.hidup) / TOTAL, '--batas': BATAS / TOTAL } as CSSProperties}><i /></div>
            <p role="status">Stake yang hidup: <b>{hitungSuara(setelan.hidup)} dari {TOTAL}</b>, butuh lebih dari {BATAS} (garis tegak).</p>
            <p id={`${uid}kunci`}>
              {committed
                ? 'Blok ini sudah final. Mematikan validator sekarang tidak mengubahnya. Tekan "Ulangi" untuk mencoba lagi.'
                : 'Hapus centang untuk mematikan validator.'}
            </p>
          </fieldset>
        </Peta>

        <div className="pj-kendali">
          {/* aria-disabled supaya fokus tidak hilang saat tombolnya nonaktif */}
          <button className="pj-utama" aria-disabled={!bolehMaju} aria-describedby={`${uid}alasan`} onClick={() => { if (bolehMaju) setI(i + 1); }}>Langkah berikutnya</button>
          <button aria-disabled={i === 0} aria-describedby={`${uid}alasan`} onClick={() => { if (i > 0) kembali(); }}>Kembali</button>
          <button aria-disabled={i >= lompatKe} onClick={() => { if (i < lompatKe) setI(lompatKe); }}>Lompat ke L1</button>
          <button onClick={() => { setSetelan(SETELAN_AWAL); mulaiLagi(); }}>Ulangi</button>
          <p className="pj-ringkas" aria-hidden="true"><b>{i + 1}/{langkah.length} {NAMA_LANGKAH[langkah[i]]}.</b> {i === tampil && h?.judul}</p>
          <p id={`${uid}alasan`}>{alasan}</p>
        </div>
        <div className="pj-jelas">
          <h3>Langkah {i + 1} dari {langkah.length}: {NAMA_LANGKAH[langkah[i]]}</h3>
          <p>{penjelasan(id, langkah[i])}</p>
          {h && i === tampil && (
            <div className="pj-hasil">
              <p><strong>{h.judul}</strong></p>
              {h.kode && <pre>{h.kode}</pre>}
              <p>{h.isi}</p>
            </div>
          )}
        </div>

        <table className="pj-state">
          <thead><tr><th colSpan={2} scope="col">Isi state</th><th scope="col">Sebelum aksi</th><th scope="col">Sesudah langkah {tampil + 1}</th></tr></thead>
          {(['HyperCore', 'HyperEVM'] as const).map((bagian) => (
            <tbody key={bagian}>
              {BARIS.filter((b) => b.bagian === bagian).map((b, n, semua) => {
                const [dulu, kini] = [b.nilai(STATE_AWAL), b.nilai(k.state)];
                return (
                  <tr key={b.nama} className={dulu === kini ? undefined : 'pj-berubah'}>
                    {n === 0 && <th scope="rowgroup" rowSpan={semua.length}>{bagian}</th>}
                    <th scope="row">{b.nama}</th>
                    <td>{dulu} <small>{b.satuan}</small></td>
                    <td>{dulu !== kini && <em>berubah</em>} {kini} <small>{b.satuan}</small></td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>

      <p className="pj-suaraLayar" aria-live="polite">
        {`Langkah ${tampil + 1} dari ${langkah.length}: ${NAMA_LANGKAH[k.langkah]}. ${penjelasan(id, k.langkah)} ${h ? `${h.judul}. ${h.isi}` : ''} ${berubahDiSini.join(' ')}`}
      </p>

      <aside className="pj-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Lima validator dengan stake buatan. Mainnet punya 27 validator aktif pada 25 Desember 2026.</li>
          <li>Pemungutan suara digambar satu kali. HyperBFT memakai beberapa tahap dan memprosesnya tumpang tindih.</li>
          <li>Validator hanya hidup atau mati. Validator yang berbohong tidak disimulasikan.</li>
          <li>Blok L1 yang menghasilkan blok HyperEVM juga melewati konsensus yang sama. Di sini tidak digambar ulang.</li>
          <li>Jumlah dan harga gas adalah angka buatan. Margin, fee trading, dan funding diabaikan, jadi USDC tidak berubah saat order terisi.</li>
          <li>Server bisa menolak lebih awal, misalnya karena tanda tangan salah. Kasus itu ada di tabel sesudah percobaan ini.</li>
        </ul>
      </aside>
    </section>
  );
}

/* Peta jalur. Digambar dalam piksel sesuai lebar wadah, jadi hurufnya tidak ikut mengecil. */

type Titik = readonly [x: number, y: number];
type Tempat = 'wallet' | 'server' | 'mempool' | 'validator' | 'l1' | 'antreEvm' | 'evm' | 'antreCore' | 'core';
const TEMPAT: Record<Langkah, Tempat> = {
  'tanda-tangan': 'wallet', server: 'server', mempool: 'mempool', suara: 'validator', 'blok-l1': 'l1',
  'antre-evm': 'antreEvm', 'blok-evm': 'evm', 'antre-core': 'antreCore', core: 'core', jawaban: 'wallet',
};
const STASIUN: { t: Tempat; nama: string; arti: string; ikon: string }[] = [
  { t: 'wallet', nama: 'Wallet', arti: 'tanda tangan', ikon: 'M-9-6H7v3M-9-6V7H9V-3H-9M5 2h.5' },
  { t: 'server', nama: 'Server', arti: 'meneruskan', ikon: 'M-8-8H8v6H-8zM-8 2H8v6H-8zM4-5h.5M4 5h.5' },
  { t: 'mempool', nama: 'Mempool', arti: 'antrean', ikon: 'M-7-7v14M0-7v14M7-7v14' },
  { t: 'validator', nama: 'Validator', arti: 'memilih blok', ikon: 'M-7 0l5 5L7-5' },
  { t: 'l1', nama: 'Blok L1', arti: 'urutan final', ikon: 'M0-9l8 4.5v9L0 9l-8-4.5v-9zM-8-4.5L0 0l8-4.5M0 0v9' },
  { t: 'core', nama: 'HyperCore', arti: 'order book, posisi', ikon: 'M-8-6h7M-8-2H8M-8 2h11M-8 6h5' },
  { t: 'evm', nama: 'HyperEVM', arti: 'smart contract', ikon: 'M-4-6l-5 6 5 6M4-6l5 6-5 6' },
];
const R = 20;
const LEBAR_DATAR = 900;

interface Tata { datar: boolean; tinggi: number; titik: Record<Tempat, Titik>; tiket: Record<Tempat, Titik>; kotak: number[]; kartu: Record<'core' | 'evm', number[]> }
function tata(w: number): Tata {
  const datar = w >= LEBAR_DATAR;
  if (datar) {
    const [y, yEvm, yAntre, kiri] = [84, 230, 157, w * 0.615];
    const x = (n: number) => 48 + n * ((w * 0.555 - 48) / 4);
    const xBagian = kiri + 108;
    const titik = {
      wallet: [x(0), y], server: [x(1), y], mempool: [x(2), y], validator: [x(3), y], l1: [x(4), y],
      core: [xBagian, y], antreEvm: [kiri + 32, yEvm], evm: [xBagian, yEvm], antreCore: [xBagian, yAntre],
    } as const;
    const tiket = Object.fromEntries(Object.entries(titik).map(([t, [a, b]]) => [t, [a, b - 38]])) as unknown as Tata['tiket'];
    tiket.antreCore = [xBagian + 80, yAntre];
    return {
      datar, tinggi: 298, titik, tiket, kotak: [kiri, 1, w - kiri - 1, 296],
      kartu: { core: [kiri + 64, 32, w - kiri - 78, 94], evm: [kiri + 64, 180, w - kiri - 78, 100] },
    };
  }
  const y = (n: number) => 26 + n * 56;
  const [x, xBagian, kanan] = [28, 86, Math.min(w - 66, 290)];
  const titik = {
    wallet: [x, y(0)], server: [x, y(1)], mempool: [x, y(2)], validator: [x, y(3)], l1: [x, y(4)],
    core: [xBagian, 362], antreCore: [xBagian, 425], antreEvm: [x, 425], evm: [xBagian, 492],
  } as const;
  const tiket = Object.fromEntries(Object.entries(titik).map(([t, [, b]]) => [t, [kanan, t === 'core' || t === 'evm' ? b - 26 : b]])) as unknown as Tata['tiket'];
  return {
    datar, tinggi: 548, titik, tiket, kotak: [1, 284, w - 2, 262],
    kartu: { core: [54, 318, w - 64, 86], evm: [54, 448, w - 64, 86] },
  };
}

function Peta({ id, i, tampil, tertahan, children }: { id: IdAksi; i: number; tampil: number; tertahan: boolean; children: ReactNode }) {
  const wadah = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(0);
  useLayoutEffect(() => {
    const el = wadah.current!;
    const ukur = () => setLebar(el.clientWidth);
    ukur();
    const o = new ResizeObserver(ukur);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const { langkah, lewat } = AKSI[id];
  const { datar, tinggi, titik: p, tiket, kotak, kartu } = tata(lebar);
  const g = (...t: Titik[]) => `M${t.map((a) => a.join(' ')).join('L')}`;
  const cabang = datar
    ? `M${p.l1.join(' ')}H${p.l1[0] + 30}C${p.l1[0] + 70} ${p.l1[1]} ${p.antreEvm[0] - 62} ${p.antreEvm[1]} ${p.antreEvm[0] - 16} ${p.antreEvm[1]}H${p.antreEvm[0]}`
    : g(p.l1, p.antreEvm);
  const dariKontrak = id === 'kontrak';
  /** Ruas jalur, dengan langkah yang membuatnya dilewati. */
  const ruas: [kunci: string, d: string, lewat: boolean][] = [
    ['server', g(p.wallet, p.server), true], ['mempool', g(p.server, p.mempool), true], ['suara', g(p.mempool, p.validator), true], ['blok-l1', g(p.validator, p.l1), true],
    ['core', datar ? g(p.l1, p.core) : g(p.l1, [p.l1[0], p.core[1]], p.core), lewat === 'api'],
    ['antre-evm', cabang, true], ['blok-evm', datar ? g(p.antreEvm, p.evm) : g(p.antreEvm, [p.antreEvm[0], p.evm[1]], p.evm), true],
    ['antre-core', g(p.evm, p.antreCore), true], ['core', g(p.antreCore, p.core), dariKontrak],
  ];
  const sudah = (l: string) => { const n = langkah.indexOf(l as Langkah); return n > 0 && n <= i; };
  const kelas = (t: Tempat) => (TEMPAT[langkah[tampil]] === t ? 'pj-kini' : langkah.slice(0, tampil).some((l) => TEMPAT[l] === t) ? 'pj-lewat' : '');

  // Saat jawaban dikirim, aksinya sendiri tetap di tempat ia dijalankan.
  const diam = langkah[i] === 'jawaban' ? langkah[i - 1] : langkah[i];
  const aksiDi = tiket[TEMPAT[diam]];
  const jawab = sudah('jawaban');
  const asal = tiket[lewat === 'api' ? 'core' : 'evm'];
  const titipan = dariKontrak && i >= langkah.indexOf('antre-core');
  const jeda: Titik = [(p.validator[0] + p.l1[0]) / 2, (p.validator[1] + p.l1[1]) / 2];

  return (
    <div className={`pj-peta ${datar ? 'pj-datar' : ''}`} ref={wadah}>
      {lebar > 0 && (
        <svg width={lebar} height={tinggi} role="img" aria-label="Jalur: Wallet, Server, Mempool, Validator, Blok L1, lalu bercabang ke HyperCore dan HyperEVM di dalam satu state.">
          <rect className="pj-kotak" x={kotak[0]} y={kotak[1]} width={kotak[2]} height={kotak[3]} />
          <text className="pj-nama" x={datar ? kotak[0] + 14 : kartu.core[0]} y={kotak[1] + 21}>Satu state</text>
          {(['core', 'evm'] as const).map((b) => <rect key={b} className="pj-kartu" x={kartu[b][0]} y={kartu[b][1]} width={kartu[b][2]} height={kartu[b][3]} />)}
          {ruas.map(([l, d], n) => <path key={n} className="pj-rel" d={d} />)}
          {ruas.map(([l, d, dipakai], n) => <path key={n} className={`pj-rel pj-isi ${dipakai && sudah(l) ? 'pj-lewat' : ''}`} d={d} pathLength={1} />)}
          {(['antreEvm', 'antreCore'] as const).map((t) => <circle key={t} className={`pj-antre ${kelas(t)}`} cx={p[t][0]} cy={p[t][1]} r={9} />)}
          {STASIUN.map(({ t, nama, arti, ikon }) => {
            const [x, y] = p[t];
            const samping = !datar || t === 'core' || t === 'evm';
            return (
              <Fragment key={t}>
                <g className={`pj-stasiun ${kelas(t)}`} transform={`translate(${x} ${y})`}><circle r={R} /><path d={ikon} /></g>
                <g textAnchor={samping ? 'start' : 'middle'} transform={samping ? `translate(${x + R + 12} ${y - 2})` : `translate(${x} ${y + R + 18})`}>
                  <text className="pj-nama">{nama}</text>
                  <text className="pj-arti" y={17}>{t === 'server' ? `${arti} (${lewat === 'api' ? 'API' : 'RPC'})` : arti}</text>
                </g>
              </Fragment>
            );
          })}
          {tertahan && (
            <g className="pj-tertahan" transform={`translate(${jeda.join(' ')})`}>
              <rect x={-9} y={-11} width={18} height={22} /><path d="M-4-9v18M4-9v18" />
              <text x={datar ? 7 : 20} y={datar ? -16 : 5} textAnchor={datar ? 'middle' : 'start'}>tertahan</text>
            </g>
          )}
          <Tiket teks={titipan ? 'Order kontrak' : lewat === 'api' ? 'Order' : 'Transaksi'} di={aksiDi} />
          {jawab && <Tiket teks={lewat === 'api' ? 'Jawaban' : 'Receipt'} di={tiket.wallet} dari={asal} />}
        </svg>
      )}
      {children}
      <ul className="pj-legenda" aria-label="Keterangan gambar">
        <li><i className="pj-l-aksi" />Label kuning: yang sedang berjalan</li>
        <li><i className="pj-l-jawab" />Label putih: jawaban ke pengirim</li>
        <li><i className="pj-l-lewat" />Garis tebal gelap: sudah dilewati</li>
        <li><i className="pj-l-kini" />Lingkaran kuning: langkah sekarang</li>
      </ul>
    </div>
  );
}

function Tiket({ teks, di, dari }: { teks: string; di: Titik; dari?: Titik }) {
  const l = teks.length * 7.6 + 20;
  const gaya = { transform: `translate(${di[0]}px, ${di[1]}px)`, ...(dari && { '--dari': `translate(${dari[0]}px, ${dari[1]}px)` }) } as CSSProperties;
  return (
    <g className={`pj-tiket ${dari ? 'pj-jawaban' : ''}`} style={gaya}>
      <rect x={-l / 2} y={-12} width={l} height={24} /><text textAnchor="middle" y={5}>{teks}</text>
    </g>
  );
}
