import { useEffect, useId, useRef, useState } from 'react';
import { formatEther, parseEther, type Abi, type AbiFunction, type AbiParameter, type Address } from 'viem';
import { compile, type Kontrak } from '../mesin/compiler';
import { AKUN_CONTOH, Simulator, type HasilPanggilan } from '../mesin/evm';
import { CORE_BAWAAN } from '../mesin/lab';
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
}

interface Rantai { sim: Simulator; k: Kontrak; alamat: Address }
interface Catatan { no: number; dari: string; panggilan: string; hasil: HasilPanggilan }
interface Keadaan { storage: BarisStorage[]; saldo: [string, bigint][] }

export default function Penjelajah({ kode, kontrak, args = [], tampilkanSlot = false }: Props) {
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
    return {
      storage: await bacaStorage(k.tataLetak, (s) => sim.slot(alamat, s), AKUN_CONTOH),
      saldo: await Promise.all(Object.entries(akun).map(async ([n, a]) => [n, await sim.saldo(a)] as [string, bigint])),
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
      const sim = await Simulator.buat(CORE_BAWAAN);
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

  async function panggil(f: AbiFunction, isian: string[], hype: string) {
    if (!rantai || !keadaan || sibuk) return;
    setSibuk(true);
    setGalat('');
    try {
      const nilai = f.inputs.map((p, i) => ubahIsian(p, isian[i] ?? ''));
      const hasil = await rantai.sim.panggil(rantai.alamat, rantai.k.abi, f.name, nilai, {
        dari: AKUN_CONTOH[dari],
        nilai: f.stateMutability === 'payable' ? parseEther(hype || '0') : 0n,
      });
      const baru = await baca(rantai);
      const lama = new Map([...keadaan.storage.map((b) => [b.nama, b.nilai] as const), ...keadaan.saldo.map(([n, s]) => [`saldo:${n}`, String(s)] as const)]);
      setBerubah(new Set([
        ...baru.storage.filter((b) => lama.get(b.nama) !== b.nilai).map((b) => b.nama),
        ...baru.saldo.filter(([n, s]) => lama.get(`saldo:${n}`) !== String(s)).map(([n]) => `saldo:${n}`),
      ]));
      setKeadaan(baru);
      const panggilan = `${f.name}(${isian.join(', ')})${f.stateMutability === 'payable' ? ` + ${hype || 0} HYPE` : ''}`;
      setCatatan((c) => [{ no: c.length + 1, dari, panggilan, hasil }, ...c]);
    } catch (e) {
      setGalat(e instanceof Error ? e.message.split('\n')[0] : String(e));
    } finally {
      setSibuk(false);
    }
  }

  if (!rantai || !keadaan) {
    return (
      <section className="penjelajah" aria-label={`Penjelajah ${kontrak}`}>
        <pre className="kode">{kode.trim()}</pre>
        <div className="aksi">
          <button className="utama" onClick={mulai} aria-disabled={sibuk}>
            {sibuk ? 'Menyiapkan...' : `Deploy ${kontrak}`}
          </button>
          {galat && <p role="alert" className="salah">{galat}</p>}
        </div>
      </section>
    );
  }

  const fungsi = (rantai.k.abi as Abi).filter((i): i is AbiFunction => i.type === 'function');
  return (
    <section className="penjelajah" aria-label={`Penjelajah ${kontrak}`} ref={isi} tabIndex={-1}>
      <details>
        <summary>Lihat kode {kontrak}</summary>
        <pre className="kode">{kode.trim()}</pre>
      </details>
      <div className="dua-kolom">
        <div>
          <fieldset className="akun">
            <legend>Panggil sebagai</legend>
            {Object.keys(AKUN_CONTOH).map((n) => (
              <label key={n}>
                <input type="radio" name={idGrup} checked={dari === n} onChange={() => setDari(n)} /> {n}
              </label>
            ))}
          </fieldset>
          {fungsi.map((f) => (
            <FormFungsi key={f.name + f.inputs.length} f={f} sibuk={sibuk} panggil={panggil} />
          ))}
          {galat && <p role="alert" className="salah">{galat}</p>}
          <button onClick={mulai} aria-disabled={sibuk}>Deploy ulang dari nol</button>
        </div>
        <div>
          <h3>Storage kontrak</h3>
          <table>
            <thead><tr>{tampilkanSlot && <th>Slot</th>}<th>Variabel</th><th>Nilai</th></tr></thead>
            <tbody>
              {keadaan.storage.map((b) => (
                <tr key={b.nama} className={berubah.has(b.nama) ? 'berubah' : ''}>
                  {tampilkanSlot && <td><code title={b.slot}>{pendek(b.slot)}</code></td>}
                  <td><code>{b.nama}</code></td>
                  <td>{pendek(b.nilai)}{berubah.has(b.nama) && <span className="tanda"> berubah</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Saldo HYPE</h3>
          <table>
            <tbody>
              {keadaan.saldo.map(([n, s]) => (
                <tr key={n} className={berubah.has(`saldo:${n}`) ? 'berubah' : ''}>
                  <td>{n}</td>
                  <td>{formatEther(s)}{berubah.has(`saldo:${n}`) && <span className="tanda"> berubah</span>}</td>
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
            <strong>{c.dari}</strong> memanggil <code>{c.panggilan}</code>{' '}
            {c.hasil.berhasil ? (
              <span className="benar">berhasil{c.hasil.nilai !== undefined && `, hasilnya ${tulis(c.hasil.nilai)}`}</span>
            ) : (
              <span className="salah">dibatalkan: {c.hasil.sebab?.replace(/0x[0-9a-f]{40}\b/gi, (a) => namaAkun(a, AKUN_CONTOH))}</span>
            )}{' '}
            <small>({c.hasil.gas.toLocaleString('id-ID')} gas eksekusi)</small>
            {c.hasil.event.map((e, i) => (
              <div key={i}>
                Event <code>{e.nama}</code>: {Object.entries(e.args).map(([k, v]) => `${k} = ${tulis(v)}`).join(', ')}
              </div>
            ))}
          </li>
        ))}
      </ol>
      {catatan.length === 0 && <p>Belum ada panggilan. Pilih akun, lalu panggil satu fungsi.</p>}
    </section>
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
              <input value={isian[i]} onChange={(e) => ganti(i, e.target.value)} inputMode={/int/.test(p.type) ? 'numeric' : 'text'} />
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

function ubahIsian(p: AbiParameter, teks: string): unknown {
  const nama = p.name || p.type;
  if (p.type === 'address') return AKUN_CONTOH[teks];
  if (p.type === 'bool') return teks === 'true';
  if (/^u?int\d*$/.test(p.type)) {
    if (!teks.trim()) throw new Error(`Isi ${nama} dulu.`);
    if (!/^-?\d+$/.test(teks.trim())) throw new Error(`Isi ${nama} dengan bilangan bulat yang sudah jadi, misalnya 5. Pecahan dan rumus tidak diterima.`);
    return BigInt(teks.trim());
  }
  if (/\[|tuple/.test(p.type)) {
    try { return JSON.parse(teks); } catch { throw new Error(`Isi ${nama} dalam format JSON, misalnya [1, 2]`); }
  }
  return teks;
}

const pendek = (s: string) => (/^0x[0-9a-f]{20,}$/i.test(s) ? `${s.slice(0, 6)}...${s.slice(-4)}` : s);

function tulis(v: unknown): string {
  if (Array.isArray(v)) return `(${v.map(tulis).join(', ')})`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${k}: ${tulis(x)}`).join(', ')}}`;
  return pendek(namaAkun(String(v), AKUN_CONTOH));
}
