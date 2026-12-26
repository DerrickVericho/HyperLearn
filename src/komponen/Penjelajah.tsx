import { useEffect, useId, useRef, useState } from 'react';
import { formatEther, parseAbi, parseEther, type Abi, type AbiFunction, type AbiParameter, type Address } from 'viem';
import { compile, type Kontrak } from '../mesin/compiler';
import { AKUN_CONTOH, Simulator, WHYPE, type HasilPanggilan } from '../mesin/evm';
import { CORE_BAWAAN } from '../mesin/lab';
import { CORE_POTRET } from '../mesin/potret';
import { solcBrowser } from '../mesin/solc-browser';
import { bacaStorage, namaAkun, type BarisStorage } from '../mesin/storage';
import './belajar.css';

interface Props {
  /** Kode sumber lengkap yang akan di-deploy. */
  kode: string;
  /** Nama kontrak di dalam kode. */
  kontrak: string;
  /** Argumen constructor. */
  args?: unknown[];
  /** Tampilkan nomor slot storage. */
  tampilkanSlot?: boolean;
  /** Fungsi yang dipakai di langkah pelajaran, menurut urutannya. Fungsi lain dilipat. */
  utama?: string[];
  /** Kodenya berisi jawaban lab, jadi dilipat sejak awal. */
  berisiJawaban?: boolean;
  /** Precompile menjawab dengan nilai mainnet yang direkam, bukan harga contoh. */
  potret?: boolean;
}

interface Rantai { sim: Simulator; k: Kontrak; alamat: Address }
interface Catatan { no: number; dari: string; kerja: string; panggilan: string; hasil: HasilPanggilan }
interface Keadaan { storage: BarisStorage[]; saldo: { nama: string; hype: bigint; whype: bigint }[]; waktu: bigint }
const ABI_SALDO = parseAbi(['function balanceOf(address) view returns (uint256)']);

export default function Penjelajah({ kode, kontrak, args = [], tampilkanSlot = false, utama, berisiJawaban = false, potret = false }: Props) {
  const idGrup = useId(); // satu halaman bisa memuat kontrak yang sama dua kali
  const [rantai, setRantai] = useState<Rantai>();
  const [keadaan, setKeadaan] = useState<Keadaan>();
  const [berubah, setBerubah] = useState<Set<string>>(new Set());
  const [catatan, setCatatan] = useState<Catatan[]>([]);
  const [dari, setDari] = useState('Ani');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const isi = useRef<HTMLElement>(null);
  const sudahDeploy = rantai !== undefined;
  useEffect(() => { if (sudahDeploy) isi.current?.focus({ preventScroll: true }); }, [sudahDeploy]); // tombol Deploy hilang

  async function baca({ sim, k, alamat }: Rantai): Promise<Keadaan> {
    const akun = { ...AKUN_CONTOH, [kontrak]: alamat };
    // Satu per satu: EVM tidak bisa menjalankan dua panggilan sekaligus.
    const saldo: Keadaan['saldo'] = [];
    for (const [nama, a] of Object.entries(akun)) saldo.push({ nama, hype: await sim.saldo(a), whype: await saldoWhype(sim, a) });
    return {
      storage: await bacaStorage(k.tataLetak, (s) => sim.slot(alamat, s), AKUN_CONTOH),
      saldo,
      waktu: sim.waktu,
    };
  }

  async function mulai() {
    if (sibuk) return;
    setSibuk(true);
    setGalat('');
    try {
      const h = await compile(solcBrowser, { 'Contoh.sol': kode });
      const k = h.kontrak[`Contoh.sol:${kontrak}`];
      if (!h.berhasil || !k) throw new Error(h.galat[0]?.pesan ?? `Kontrak ${kontrak} tidak ditemukan`);
      const sim = await Simulator.buat(potret ? CORE_POTRET : CORE_BAWAAN);
      const r = { sim, k, alamat: await sim.deploy(k, args) };
      setKeadaan(await baca(r));
      setRantai(r);
      setCatatan([]);
      setBerubah(new Set());
    } catch (e) {
      setGalat(e instanceof Error ? e.message : String(e));
    } finally {
      setSibuk(false);
    }
  }

  function panggil(f: AbiFunction, isian: string[], hype: string) {
    const bayar = f.stateMutability === 'payable';
    return jalankan('memanggil', `${f.name}(${isian.join(', ')})${bayar ? ` + ${tanpaSatuan(hype) || 0} HYPE` : ''}`, ({ sim, k, alamat }) =>
      sim.panggil(alamat, k.abi, f.name, f.inputs.map((p, i) => ubahIsian(p, isian[i] ?? '')), {
        dari: AKUN_CONTOH[dari],
        nilai: bayar ? bacaHype(hype) : 0n,
      }));
  }

  async function majukan(teks: string) {
    if (!rantai || sibuk) return;
    try {
      const detik = bacaAngka('detik', teks, '7 days');
      if (detik < 0n) throw new Error('Waktu hanya bisa maju. Isi angka positif.');
      rantai.sim.majukanWaktu(detik);
      setGalat('');
      setBerubah(new Set());
      setKeadaan(await baca(rantai));
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  async function jalankan(kerja: string, panggilan: string, aksi: (r: Rantai) => Promise<HasilPanggilan>) {
    if (!rantai || !keadaan || sibuk) return;
    setSibuk(true);
    setGalat('');
    try {
      const hasil = await aksi(rantai);
      const baru = await baca(rantai);
      const lama = nilaiBernama(keadaan);
      setBerubah(new Set([...nilaiBernama(baru)].filter(([n, v]) => lama.get(n) !== v).map(([n]) => n)));
      setKeadaan(baru);
      setCatatan((c) => [{ no: c.length + 1, dari, kerja, panggilan, hasil }, ...c]);
    } catch (e) {
      setGalat(e instanceof Error ? e.message.split('\n')[0] : String(e));
    } finally {
      setSibuk(false);
    }
  }

  const lihatKode = (
    <details>
      <summary>Lihat kode {kontrak}{berisiJawaban && ' (berisi jawaban lab)'}</summary>
      <pre className="kode">{kode.trim()}</pre>
    </details>
  );
  if (!rantai || !keadaan) {
    return (
      <section className="penjelajah" aria-label={`Penjelajah ${kontrak}`}>
        {berisiJawaban ? lihatKode : <pre className="kode">{kode.trim()}</pre>}
        <div className="aksi">
          <button className="utama" onClick={mulai} aria-disabled={sibuk}>
            {sibuk ? 'Menyiapkan...' : `Deploy ${kontrak}`}
          </button>
          {galat && <p role="alert" className="salah">{galat}</p>}
        </div>
      </section>
    );
  }

  const semuaFungsi = (rantai.k.abi as Abi).filter((i): i is AbiFunction => i.type === 'function');
  const fungsi = utama?.flatMap((n) => semuaFungsi.filter((f) => f.name === n)) ?? semuaFungsi;
  const fungsiLain = semuaFungsi.filter((f) => !fungsi.includes(f));
  const form = (f: AbiFunction) => <FormFungsi key={f.name + f.inputs.length} f={f} sibuk={sibuk} panggil={panggil} />;
  const akun = { ...AKUN_CONTOH, [kontrak]: rantai.alamat, WHYPE };
  const terakhir = catatan[0];
  // Mapping bertingkat punya satu baris per pasangan akun. Yang masih 0 hanya memenuhi layar.
  const kosong = (b: BarisStorage) => b.nama.includes('][') && ['0', 'false'].includes(b.nilai) && !berubah.has(b.nama);
  const banyakKosong = keadaan.storage.filter(kosong).length;
  const terimaLangsung = (rantai.k.abi as Abi).some((i) => i.type === 'receive');
  const adaWhype = keadaan.saldo.some((s) => s.whype > 0n);
  const tanda = (kunci: string) => berubah.has(kunci) && <span className="tanda"> berubah</span>;
  return (
    <section className="penjelajah" aria-label={`Penjelajah ${kontrak}`} ref={isi} tabIndex={-1}>
      {lihatKode}
      {/* Ikut bergulir, supaya akun dan hasil terakhir terlihat dari tombol mana pun. */}
      <div className="kemudi">
        <fieldset className="akun">
          <legend>Panggil sebagai</legend>
          {Object.keys(AKUN_CONTOH).map((n) => (
            <label key={n}>
              <input type="radio" name={idGrup} checked={dari === n} onChange={() => setDari(n)} /> {n}
            </label>
          ))}
        </fieldset>
        {galat ? <p role="alert" className="salah">{galat}</p> : (
          <p className="terakhir">
            {terakhir ? <Hasil c={terakhir} akun={akun} /> : 'Belum ada panggilan. Pilih akun, lalu panggil satu fungsi.'}
            {berubah.size > 0 && <>. Berubah: {[...berubah].map((b) => b.replace('saldo:', 'HYPE ').replace('whype:', 'WHYPE ')).join(', ')}.</>}
          </p>
        )}
      </div>
      <div className="dua-kolom">
        <div>
          {fungsi.map(form)}
          {terimaLangsung && (
            <FormSatu label="kirim" satuan="HYPE" tombol="Kirim HYPE langsung" sibuk={sibuk}
              kirim={(v) => jalankan('mengirim', `${tanpaSatuan(v) || 0} HYPE langsung`, ({ sim, k, alamat }) => sim.kirim(alamat, k.abi, bacaHype(v), AKUN_CONTOH[dari]))} />
          )}
          {/block\.timestamp/.test(kode) && (
            <>
              <FormSatu label="maju" satuan="detik, atau 7 days" tombol="Majukan waktu" sibuk={sibuk} kirim={majukan} />
              <p role="status">Waktu blok: {String(keadaan.waktu)} <small>({tulisWaktu(keadaan.waktu)})</small></p>
            </>
          )}
          {fungsiLain.length > 0 && (
            <details>
              <summary>{fungsiLain.length} fungsi lain</summary>
              {fungsiLain.map(form)}
            </details>
          )}
          <button className="ulang" onClick={mulai} aria-disabled={sibuk}>Deploy ulang dari nol</button>
        </div>
        <div className="keadaan">
          <h3>Storage kontrak</h3>
          {keadaan.storage.length === 0 ? <p className="catatan-kecil">Kontrak ini tidak menyimpan apa pun.</p> : <table>
            <thead><tr>{tampilkanSlot && <th>Slot</th>}<th>Variabel</th><th>Nilai</th></tr></thead>
            <tbody>
              {keadaan.storage.filter((b) => !kosong(b)).map((b) => (
                <tr key={b.nama} className={berubah.has(b.nama) ? 'berubah' : ''}>
                  {tampilkanSlot && <td><code title={b.slot}>{pendek(b.slot)}</code></td>}
                  <td><code>{b.nama}</code></td>
                  <td>{pendek(b.nilai)}{b.tipe === 'uint256' && <small>{dalamEther(b.nilai)}</small>}{tanda(b.nama)}</td>
                </tr>
              ))}
            </tbody>
          </table>}
          {banyakKosong > 0 && <p className="catatan-kecil">{banyakKosong} pasangan akun di mapping bertingkat masih kosong, jadi tidak ditampilkan.</p>}
          <h3>Saldo {adaWhype ? 'HYPE dan WHYPE' : 'HYPE'}</h3>
          <table>
            {adaWhype && <thead><tr><th>Pemilik</th><th>HYPE</th><th>WHYPE</th></tr></thead>}
            <tbody>
              {keadaan.saldo.map(({ nama: n, hype, whype }) => (
                <tr key={n} className={berubah.has(`saldo:${n}`) || berubah.has(`whype:${n}`) ? 'berubah' : ''}>
                  <td>{n}</td>
                  <td>{formatEther(hype)}{tanda(`saldo:${n}`)}</td>
                  {adaWhype && <td>{formatEther(whype)}{tanda(`whype:${n}`)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <h3>Riwayat panggilan</h3>
      <ol className="riwayat" reversed role="log">
        {catatan.map((c) => (
          <li key={c.no}>
            <Hasil c={c} akun={akun} />{' '}
            <small>({c.hasil.gas.toLocaleString('id-ID')} gas eksekusi)</small>
            {c.hasil.event.map((e, i) => (
              <div key={i}>
                Event <code>{e.nama}</code>: {Object.entries(e.args).map(([k, v]) => `${k} = ${tulis(v, akun)}`).join(', ')}
              </div>
            ))}
          </li>
        ))}
      </ol>
      {catatan.length === 0 && <p>Masih kosong.</p>}
    </section>
  );
}

function Hasil({ c, akun }: { c: Catatan; akun: Record<string, Address> }) {
  return (
    <>
      <strong>{c.dari}</strong> {c.kerja} <code>{c.panggilan}</code>{' '}
      {c.hasil.berhasil ? (
        <span className="benar">berhasil{c.hasil.nilai !== undefined && `, hasilnya ${tulis(c.hasil.nilai, akun)}`}</span>
      ) : (
        <span className="salah">dibatalkan: {c.hasil.sebab?.replace(/0x[0-9a-f]{40}\b/gi, (a) => pendek(namaAkun(a, akun))).replace(/\b\d{16,27}\b/g, (n) => n + dalamEther(n))}</span>
      )}
    </>
  );
}

function FormFungsi({ f, sibuk, panggil }: { f: AbiFunction; sibuk: boolean; panggil: (f: AbiFunction, isian: string[], hype: string) => void }) {
  const [isian, setIsian] = useState<string[]>(f.inputs.map((p) => (p.type === 'address' ? 'Ani' : p.type === 'bool' ? 'true' : '')));
  const [hype, setHype] = useState('');
  const ganti = (i: number, v: string) => setIsian(isian.map((x, j) => (j === i ? v : x)));
  const hanyaBaca = f.stateMutability === 'view' || f.stateMutability === 'pure';
  return (
    <form className="fungsi" onSubmit={(e) => { e.preventDefault(); panggil(f, isian, hype); }}>
      {f.inputs.map((p, i) => {
        const label = p.name || `argumen ${i + 1}`;
        const opsi = p.type === 'address' ? Object.keys(AKUN_CONTOH) : p.type === 'bool' ? ['true', 'false'] : undefined;
        return (
          <label key={i}>
            {label} <small>{p.type}</small>
            {opsi ? (
              <select value={isian[i]} onChange={(e) => ganti(i, e.target.value)}>{opsi.map((o) => <option key={o}>{o}</option>)}</select>
            ) : (
              <input value={isian[i]} onChange={(e) => ganti(i, e.target.value)} />
            )}
          </label>
        );
      })}
      {f.stateMutability === 'payable' && (
        <label>kirim <small>HYPE</small><input value={hype} onChange={(e) => setHype(e.target.value)} inputMode="decimal" /></label>
      )}
      <button aria-disabled={sibuk}>{f.name}{hanyaBaca && <small> baca</small>}</button>
    </form>
  );
}

function FormSatu({ label, satuan, tombol, sibuk, kirim }: { label: string; satuan: string; tombol: string; sibuk: boolean; kirim: (v: string) => void }) {
  const [v, setV] = useState('');
  return (
    <form className="fungsi" onSubmit={(e) => { e.preventDefault(); kirim(v); }}>
      <label>{label} <small>{satuan}</small><input value={v} onChange={(e) => setV(e.target.value)} /></label>
      <button aria-disabled={sibuk}>{tombol}</button>
    </form>
  );
}

const saldoWhype = async (sim: Simulator, a: Address) => (await sim.panggil(WHYPE, ABI_SALDO, 'balanceOf', [a])).nilai as bigint;

const nilaiBernama = (k: Keadaan) => new Map([
  ...k.storage.map((b) => [b.nama, b.nilai] as const),
  ...k.saldo.flatMap((s) => [[`saldo:${s.nama}`, String(s.hype)], [`whype:${s.nama}`, String(s.whype)]] as const),
]);

const tanpaSatuan = (teks: string) => teks.trim().replace(/\s*(ether|hype)$/i, '');

function bacaHype(teks: string): bigint {
  const angka = tanpaSatuan(teks);
  if (!/^(\d+(\.\d{1,18})?)?$/.test(angka)) throw new Error('Isi jumlah HYPE dengan angka, misalnya 2 atau 0.5. Pakai titik untuk desimal.');
  return parseEther(angka || '0');
}

const SATUAN: Record<string, bigint> = { ether: 10n ** 18n, days: 86_400n, hours: 3_600n, minutes: 60n, seconds: 1n };
/** Bilangan bulat, atau penulisan dengan satuan seperti di Solidity: 2 ether, 0.5 ether, 7 days. */
function bacaAngka(nama: string, teks: string, contoh = '2 ether atau 7 days'): bigint {
  const t = teks.trim();
  if (!t) throw new Error(`Isi ${nama} dulu.`);
  const m = /^(\d+)(?:\.(\d{1,18}))?\s*(ether|days|hours|minutes|seconds)$/.exec(t);
  if (m) {
    const [, bulat, pecahan = '', satuan] = m;
    const pembagi = 10n ** BigInt(pecahan.length);
    const nilai = BigInt(bulat + pecahan) * SATUAN[satuan];
    if (nilai % pembagi === 0n) return nilai / pembagi;
  } else if (/^-?\d+$/.test(t)) return BigInt(t);
  throw new Error(`Isi ${nama} dengan bilangan bulat, misalnya 5, atau dengan satuan, misalnya ${contoh}.`);
}

export function ubahIsian(p: AbiParameter, teks: string): unknown {
  const nama = p.name || p.type;
  if (p.type === 'address') return AKUN_CONTOH[teks];
  if (p.type === 'bool') return teks === 'true';
  if (/^u?int\d*$/.test(p.type)) {
    const angka = bacaAngka(nama, teks);
    const bit = Number(p.type.match(/\d+/)?.[0] ?? 256);
    const muat = p.type.startsWith('u') ? BigInt.asUintN(bit, angka) : BigInt.asIntN(bit, angka);
    if (muat !== angka) throw new Error(`${nama} bertipe ${p.type}, jadi ${angka < 0n && p.type.startsWith('u') ? 'tidak boleh negatif' : 'angkanya terlalu besar atau terlalu kecil'}.`);
    return angka;
  }
  if (/\[|tuple/.test(p.type)) {
    try { return JSON.parse(teks); } catch { throw new Error(`Isi ${nama} dalam format JSON, misalnya [1, 2]`); }
  }
  return teks;
}

const tulisWaktu = (w: bigint) => `${new Date(Number(w) * 1000).toLocaleString('id-ID', { timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'medium' })} UTC`;

/** Keterangan untuk angka yang terlihat seperti jumlah wei. Angka kecil dan angka raksasa dibiarkan. */
function dalamEther(s: string): string {
  return /^\d{16,27}$/.test(s) ? ` (${formatEther(BigInt(s))} ether)` : '';
}

const pendek = (s: string) => (/^0x[0-9a-f]{20,}$/i.test(s) ? `${s.slice(0, 6)}...${s.slice(-4)}` : s);

export function tulis(v: unknown, akun: Record<string, Address>): string {
  if (Array.isArray(v)) return `(${v.map((x) => tulis(x, akun)).join(', ')})`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${k}: ${tulis(x, akun)}`).join(', ')}}`;
  if (typeof v === 'bigint') return `${v}${dalamEther(String(v))}`;
  const teks = namaAkun(String(v), akun);
  return teks.length === 42 ? pendek(teks) : teks; // alamat dipendekkan, isi bytes32 ditampilkan utuh
}
