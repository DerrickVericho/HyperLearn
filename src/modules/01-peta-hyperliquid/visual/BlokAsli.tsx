import { useEffect, useId, useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { desimal } from './angka';
import {
  artiJenis, bacaEvm, bacaKepala, bacaL1, bacaNomor, bacaTinggi, bagian, GalatIsi, GAS_BESAR, hasilRpc, jam, kandidatBesar, KELOMPOK, persen, singkat, waktuUtc,
  type BlokEvm, type BlokL1,
} from './blok-asli';
import { LABEL_REKAMAN, REKAMAN_BESAR, REKAMAN_KECIL, REKAMAN_L1, REKAMAN_PASANGAN } from './rekaman';
import './visual.css';

const EXPLORER = 'https://rpc.hyperliquid.xyz/explorer';
const RPC = 'https://rpc.hyperliquid.xyz/evm';

/* Pengambilan data */

/** Kirim satu permintaan baca. Kalau isinya galat, status HTTP dan isi aslinya ikut disebut. */
async function ambil<T>(url: string, isi: unknown, henti: AbortSignal, baca: (j: unknown) => T): Promise<T> {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(isi),
    signal: AbortSignal.any([henti, AbortSignal.timeout(8000)]),
  });
  const teks = await r.text();
  const cuplikan = `HTTP ${r.status}. Isi jawaban: ${teks.slice(0, 200) || '(kosong)'}`;
  if (!r.ok) throw new GalatIsi(cuplikan);
  let j: unknown;
  try { j = JSON.parse(teks); } catch { throw new GalatIsi(cuplikan); }
  try { return baca(j); } catch (e) { throw e instanceof GalatIsi ? new GalatIsi(`${e.message}\n${cuplikan}`) : e; }
}
const rpc = <T,>(method: string, params: unknown[], henti: AbortSignal, baca: (j: unknown) => T) =>
  ambil(RPC, { jsonrpc: '2.0', id: 1, method, params }, henti, baca);
const utuh = (j: unknown) => { hasilRpc(j); return j; };
const hex = (n: number) => `0x${n.toString(16)}`;

const blokL1 = (nomor: number, henti: AbortSignal) => ambil(EXPLORER, { type: 'blockDetails', height: nomor }, henti, bacaL1);
/** Nomor blok L1 terbaru didapat dari read precompile 0x...0809. */
const l1Terakhir = async (henti: AbortSignal) =>
  blokL1(await rpc('eth_call', [{ to: '0x0000000000000000000000000000000000000809', data: '0x' }, 'latest'], henti, bacaTinggi), henti);
async function blokEvm(nomor: number | 'latest', henti: AbortSignal): Promise<BlokEvm> {
  const blok = await rpc('eth_getBlockByNumber', [nomor === 'latest' ? nomor : hex(nomor), true], henti, utuh);
  return bacaEvm(blok, await rpc('eth_getBlockReceipts', [hex(bacaKepala(blok).nomor)], henti, utuh));
}
async function besarTerakhir(henti: AbortSignal): Promise<BlokEvm> {
  const { nomor, waktu } = await rpc('eth_getBlockByNumber', ['latest', false], henti, bacaKepala);
  for (const k of kandidatBesar(nomor, waktu / 1000)) {
    try {
      const kepala = await rpc('eth_getBlockByNumber', [hex(k), false], henti, bacaKepala);
      if (kepala.gasLimit === GAS_BESAR) return await blokEvm(k, henti);
    } catch (e) {
      if (!(e instanceof GalatIsi)) throw e; // nomor k + 1 bisa saja belum ada
    }
  }
  throw new GalatIsi('Blok besar tidak ketemu di enam nomor yang dicoba.');
}

const sebab = (e: unknown): string =>
  e instanceof GalatIsi ? e.message
    : e instanceof DOMException && e.name === 'TimeoutError' ? 'Tidak ada jawaban dalam 8 detik.'
    : e instanceof TypeError ? 'Jaringan tidak tersambung, atau permintaannya diblokir.'
    : String(e);

/* Tampilan */

interface Kartu<T> { isi?: T; /** Dari mana dan kapan isinya diambil. */ asal?: string; muat?: boolean; galat?: string }
interface Tugas { l1?: (h: AbortSignal) => Promise<BlokL1>; evm?: (h: AbortSignal) => Promise<BlokEvm> }

export default function BlokAsli() {
  const uid = useId();
  const [l1, setL1] = useState<Kartu<BlokL1>>({});
  const [evm, setEvm] = useState<Kartu<BlokEvm>>({});
  const [sibuk, setSibuk] = useState<'muat' | 'jeda'>();
  /** Kedua kartu dimuat oleh satu tindakan yang sama. */
  const [serentak, setSerentak] = useState(false);
  const [cariBesar, setCariBesar] = useState(false);
  const [isian, setIsian] = useState('');
  const [sisi, setSisi] = useState<'l1' | 'evm'>('l1');
  const [galatIsian, setGalatIsian] = useState('');
  const henti = useRef<AbortController>(null);
  useEffect(() => () => henti.current?.abort(), []);
  useEffect(() => {
    if (sibuk !== 'jeda') return;
    const t = setTimeout(() => setSibuk(undefined), 2000);
    return () => clearTimeout(t);
  }, [sibuk]);

  /** Hentikan permintaan lama dan buang semua pesan galat. Dipanggil di awal setiap tindakan. */
  function bersihkan() {
    henti.current?.abort();
    henti.current = new AbortController();
    setGalatIsian('');
    setL1((k) => ({ ...k, muat: false, galat: undefined }));
    setEvm((k) => ({ ...k, muat: false, galat: undefined }));
    return henti.current.signal;
  }

  async function muat({ l1: ambilL1, evm: ambilEvm }: Tugas) {
    const sinyal = bersihkan();
    setSibuk('muat');
    setSerentak(!!ambilL1 && !!ambilEvm);
    async function isiKartu<T>(tugas: ((h: AbortSignal) => Promise<T>) | undefined, ganti: (f: (k: Kartu<T>) => Kartu<T>) => void) {
      if (!tugas) return;
      ganti((k) => ({ ...k, muat: true }));
      try {
        const isi = await tugas(sinyal);
        if (!sinyal.aborted) ganti(() => ({ isi, asal: `Diambil langsung pada ${waktuUtc(Date.now())}` }));
      } catch (e) {
        if (!sinyal.aborted) ganti((k) => ({ ...k, muat: false, galat: sebab(e) }));
      }
    }
    await Promise.all([isiKartu(ambilL1, setL1), isiKartu(ambilEvm, setEvm)]);
    if (!sinyal.aborted) setSibuk('jeda');
  }

  function rekaman(isi: { l1?: BlokL1; evm?: BlokEvm }) {
    bersihkan();
    if (sibuk === 'muat') setSibuk('jeda');
    setSerentak(!!isi.l1 && !!isi.evm);
    if (isi.l1) setL1({ isi: isi.l1, asal: LABEL_REKAMAN });
    if (isi.evm) setEvm({ isi: isi.evm, asal: LABEL_REKAMAN });
  }

  function bukaNomor(e: SubmitEvent) {
    e.preventDefault();
    if (sibuk) return;
    const n = bacaNomor(isian);
    if (n === undefined) {
      bersihkan();
      setGalatIsian(/^\d{16,}$/.test(isian.trim()) ? 'Nomornya terlalu besar. Nomor blok L1 sekarang sepuluh angka, misalnya 1270862433.' : 'Isi bilangan bulat positif tanpa titik, koma, atau spasi. Contohnya 1270862433.');
      return;
    }
    setCariBesar(false);
    muat(sisi === 'l1' ? { l1: (h) => blokL1(n, h) } : { evm: (h) => blokEvm(n, h) });
  }

  const tombol = { 'aria-disabled': !!sibuk, 'aria-describedby': `${uid}jeda` };
  const pasangan = l1.isi === REKAMAN_L1 && evm.isi === REKAMAN_PASANGAN;

  return (
    <section className="ba-akar" aria-label="Penjelajah blok asli">
      <div className="ba-kendali">
        <div className="ba-tombol">
          <button className="ba-utama" {...tombol} onClick={() => { if (!sibuk) { setCariBesar(false); muat({ l1: l1Terakhir, evm: (h) => blokEvm('latest', h) }); } }}>Muat blok terakhir</button>
          <button {...tombol} onClick={() => { if (!sibuk) { setCariBesar(true); muat({ evm: besarTerakhir }); } }}>Cari blok besar terakhir</button>
        </div>
        <form className="ba-tombol" onSubmit={bukaNomor} noValidate>
          <label className="ba-nomor">Nomor blok
            <input value={isian} onChange={(e) => { setIsian(e.target.value); setGalatIsian(''); }} inputMode="numeric" autoComplete="off" aria-invalid={!!galatIsian} aria-describedby={`${uid}isian`} />
          </label>
          <fieldset className="ba-sisi">
            <legend>di sisi</legend>
            {([['l1', 'L1'], ['evm', 'HyperEVM']] as const).map(([v, nama]) => (
              <label key={v}><input type="radio" name={uid} checked={sisi === v} onChange={() => setSisi(v)} /> {nama}</label>
            ))}
          </fieldset>
          <button {...tombol}>Buka nomor</button>
        </form>
        <div className="ba-tombol" role="group" aria-labelledby={`${uid}rekaman`}>
          <span id={`${uid}rekaman`}>Buka rekaman</span>
          <button onClick={() => rekaman({ l1: REKAMAN_L1, evm: REKAMAN_PASANGAN })}>Pasangan L1 dan HyperEVM</button>
          <button onClick={() => rekaman({ evm: REKAMAN_BESAR })}>Blok besar</button>
          <button onClick={() => rekaman({ evm: REKAMAN_KECIL })}>Blok kecil 54854915</button>
        </div>
      </div>
      <p id={`${uid}isian`} role="alert" className="ba-galat">{galatIsian}</p>
      <p id={`${uid}jeda`} className="ba-jeda">
        {sibuk === 'muat' ? 'Sedang memuat. Tombol pengambil data nonaktif sampai selesai.'
          : sibuk === 'jeda' ? 'Tombol pengambil data aktif lagi dalam 2 detik, supaya tidak melewati batas permintaan.'
          : 'Hanya membaca data publik. Tidak ada wallet, dan tidak ada yang dimuat sebelum kamu menekan tombol.'}
      </p>

      {l1.isi && evm.isi && !serentak && <p className="ba-lepas"><b>Kedua blok ini dibuka terpisah</b>, jadi waktunya tidak berpasangan.</p>}
      <div className="ba-dua">
        <Bingkai judul="Blok L1" kartu={l1} sebut={l1.isi && `${desimal(l1.isi.jumlah)} transaksi`} bukaRekaman={() => rekaman({ l1: REKAMAN_L1 })}>
          {l1.isi && <IsiL1 b={l1.isi} tandai={pasangan} />}
        </Bingkai>
        <Bingkai judul="Blok HyperEVM" kartu={evm} sebut={evm.isi && `${desimal(evm.isi.transaksi.length)} transaksi`} bukaRekaman={() => rekaman({ evm: cariBesar ? REKAMAN_BESAR : REKAMAN_PASANGAN })}>
          {evm.isi && <IsiEvm b={evm.isi} tandai={pasangan} />}
        </Bingkai>
      </div>

      {pasangan && (
        <table className="ba-pasangan">
          <caption>Transaksi yang sama, dilihat dari dua sisi</caption>
          <thead><tr><td /><th scope="col">L1</th><th scope="col">HyperEVM</th></tr></thead>
          <tbody>
            <tr><th scope="row">Blok</th><td>{REKAMAN_L1.nomor}</td><td>{REKAMAN_PASANGAN.nomor}</td></tr>
            <tr><th scope="row">Waktu</th><td>{jam(REKAMAN_L1.waktu)}.{REKAMAN_L1.waktu % 1000} UTC</td><td>{jam(REKAMAN_PASANGAN.waktu)} UTC</td></tr>
            <tr><th scope="row">Hash</th><td><code>{REKAMAN_L1.contoh.find((c) => c.jenis === 'evmRawTx')!.hash}</code></td><td><code>{REKAMAN_PASANGAN.transaksi[0].hash}</code></td></tr>
          </tbody>
        </table>
      )}

      <aside className="ba-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Kedua kartu diambil hampir bersamaan, tetapi tidak berasal dari momen yang persis sama.</li>
          <li>Satu transaksi L1 membawa satu aksi, dan satu aksi bisa memuat beberapa order.</li>
          <li>Hasil per order tidak terlihat dari blok. Butuh query status order, yang dibahas di modul 14.</li>
          <li>Pada baris <code>evmRawTx</code>, alamat dari Explorer bukan alamat pengirim transaksi EVM-nya.</li>
          <li>Biaya dihitung dari gas terpakai dikali harga gas, yaitu <code>gasUsed × effectiveGasPrice</code> pada receipt.</li>
          <li>Transaksi sistem dari HyperCore ke HyperEVM tidak ditampilkan.</li>
        </ul>
      </aside>
    </section>
  );
}

function Bingkai({ judul, kartu, sebut, bukaRekaman, children }: {
  judul: string; kartu: Kartu<{ nomor: number }>; sebut?: string; bukaRekaman: () => void; children: ReactNode;
}) {
  const { isi, asal, muat, galat } = kartu;
  const [pesan, ...rinci] = (galat ?? '').split('\n');
  return (
    <section className="ba-kartu" aria-label={judul} aria-busy={!!muat}>
      <h3>{judul}</h3>
      <p role="status" className="ba-asal">
        {muat ? 'Memuat...' : isi ? `${asal}.${galat ? ' Isi lama, karena pengambilan terakhir tidak berhasil.' : ''}` : galat ? '' : 'Belum ada blok. Muat blok terakhir, atau buka rekaman.'}
        {!muat && !galat && isi && <span className="pj-suaraLayar"> {judul} {isi.nomor}, {sebut}.</span>}
      </p>
      {galat && (
        <div role="alert" className="ba-kotakGalat">
          <p><strong>Blok tidak bisa dimuat.</strong> {pesan}</p>
          {rinci.map((r) => <pre key={r}>{r}</pre>)}
          <button onClick={bukaRekaman}>Buka rekaman untuk kartu ini</button>
        </div>
      )}
      <div className={muat ? 'ba-lama' : undefined}>{children}</div>
    </section>
  );
}

const Rincian = ({ isi }: { isi: [string, ReactNode][] }) => <dl>{isi.map(([nama, nilai]) => <div key={nama}><dt>{nama}</dt><dd>{nilai}</dd></div>)}</dl>;
const Batang = ({ x, total }: { x: number; total: number }) => <span className="ba-batang" aria-hidden="true"><i style={{ width: `${bagian(x, total) * 100}%` }} data-ada={x > 0} /></span>;

function IsiL1({ b, tandai }: { b: BlokL1; tandai: boolean }) {
  return (
    <>
      <Rincian isi={[['Nomor', b.nomor], ['Waktu', waktuUtc(b.waktu)], ['Proposer', <code title={b.proposer}>{singkat(b.proposer)}</code>], ['Transaksi', desimal(b.jumlah)]]} />
      {b.jumlah === 0 ? <p><strong>Blok kosong.</strong> Tidak ada transaksi di blok ini.</p> : (
        <>
          <h4>Isi blok menurut kelompok</h4>
          <ul className="ba-komposisi">
            {KELOMPOK.map((k) => <li key={k}><span>{k}</span><Batang x={b.isi[k]} total={b.jumlah} /><b>{desimal(b.isi[k])}</b><small>{persen(b.isi[k], b.jumlah)}</small></li>)}
          </ul>
          <h4>{b.contoh.length} contoh transaksi</h4>
          <div className="ba-gulir" tabIndex={0} role="region" aria-label="Contoh transaksi L1">
            <table>
              <thead><tr><th scope="col">Jenis</th><th scope="col">Alamat</th><th scope="col">Error</th></tr></thead>
              <tbody>
                {b.contoh.map((c, n) => {
                  const sama = tandai && c.jenis === 'evmRawTx';
                  return (
                    <tr key={n} className={sama ? 'ba-sama' : undefined}>
                      <td><code>{c.jenis}</code> {sama && <em>ada di kedua sisi</em>}<small>{artiJenis(c.jenis)}</small></td>
                      <td><code title={c.alamat}>{singkat(c.alamat)}</code></td>
                      <td>{c.error ?? 'kosong'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p>Kolom error kosong tidak berarti order terisi. Explorer tidak menampilkan alasan penolakan per order.</p>
        </>
      )}
    </>
  );
}

function IsiEvm({ b, tandai }: { b: BlokEvm; tandai: boolean }) {
  return (
    <>
      <Rincian isi={[['Nomor', b.nomor], ['Waktu', waktuUtc(b.waktu)], ['Jenis blok', `${b.jenis}, gasLimit ${desimal(b.gasLimit)}`], ['Transaksi', desimal(b.transaksi.length)]]} />
      <h4>Gas terpakai dari gasLimit</h4>
      <div className="ba-gas"><Batang x={b.gasUsed} total={b.gasLimit} /><span>{desimal(b.gasUsed)} dari {desimal(b.gasLimit)} ({persen(b.gasUsed, b.gasLimit)})</span></div>
      {b.transaksi.length === 0 ? <p><strong>Blok kosong.</strong> Tidak ada transaksi di blok ini.</p> : (
        <>
          <h4>Transaksi</h4>
          <div className="ba-gulir" tabIndex={0} role="region" aria-label="Transaksi HyperEVM">
            <table>
              <thead><tr><th scope="col">Hash</th><th scope="col">Tujuan</th><th scope="col">Gas</th><th scope="col">Biaya (gwei)</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {b.transaksi.map((t) => (
                  <tr key={t.hash} className={tandai ? 'ba-sama' : undefined}>
                    <td><code title={t.hash}>{singkat(t.hash)}</code>{tandai && <em>ada di kedua sisi</em>}</td>
                    <td>{t.tujuan ? <code title={t.tujuan}>{singkat(t.tujuan)}</code> : 'membuat kontrak'}</td>
                    <td>{desimal(t.gas)}</td>
                    <td>{desimal(t.biaya, 9)}</td>
                    <td>{t.sukses ? 'sukses' : <strong className="ba-galat">revert</strong>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
