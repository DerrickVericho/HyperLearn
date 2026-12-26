import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { encodeFunctionData, type Abi, type AbiFunction, type Address, type Hex } from 'viem';
import { compile, type Kontrak } from '../mesin/compiler';
import { AKUN_CONTOH, Simulator, type HasilPanggilan } from '../mesin/evm';
import { kataMemori, lipat, semuaLangkah, susunLangkah, tulisAngka, type Kartu, type Langkah } from '../mesin/jejak';
import { CORE_BAWAAN } from '../mesin/lab';
import { solcBrowser } from '../mesin/solc-browser';
import type { Soal } from './Kuis';
import { tulis, ubahIsian } from './Penjelajah';
import './belajar.css';
import './penelusur.css';

interface Panggilan {
  fungsi: string;
  /** Isian awal, sebagai teks. Pelajar bisa mengubahnya. */
  args?: string[];
  dari?: string;
  /** Pertanyaan sebelum kartu pertama yang judulnya `sebelum`. Maju menunggu jawabannya. */
  tebak?: (Soal & { sebelum: string })[];
}
interface Props {
  kode: string;
  /** Kontrak yang dipanggil. */
  kontrak: string;
  panggilan: Panggilan[];
  /** Kontrak yang di-deploy lebih dulu. Di `args`, "@Nama" diganti alamatnya. */
  siapkan?: string;
  /** Argumen constructor. */
  args?: unknown[];
  /** Kontrak yang daftar fungsinya dipakai, kalau bukan `kontrak`. Untuk proxy. */
  abiDari?: string;
  /** Sembunyikan kode Solidity-nya, supaya yang dibaca hanya opcode. */
  tanpaSumber?: boolean;
  /** Lipat pencocokan selector menjadi satu kartu. */
  ringkas?: boolean;
}
interface Rantai { sim: Simulator; alamat: Address; abi: Abi; kontrak: Record<string, Kontrak>; akun: Record<string, Address>; nama: Record<string, string> }
interface Jejak { no: number; judul: string; data: Hex; L: Langkah[]; hasil: HasilPanggilan; tebak: (Soal & { sebelum: string })[]; tanpaTebak: boolean }

const angka = (n: number) => n.toLocaleString('id-ID');

export default function Penelusur({ kode, kontrak, panggilan, siapkan, args = [], abiDari = kontrak, tanpaSumber = false, ringkas = false }: Props) {
  const [rantai, setRantai] = useState<Rantai>();
  const [jejak, setJejak] = useState<Jejak>();
  const [posisi, setPosisi] = useState(0);
  const [terjauh, setTerjauh] = useState(0);
  const [rinci, setRinci] = useState(false);
  const [dijawab, setDijawab] = useState<Record<string, number>>({});
  /** Banyaknya panggilan yang sudah berjalan persis menurut pelajaran. -1 kalau urutannya sudah berbeda. */
  const [urutan, setUrutan] = useState(0);
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  /** Berganti setiap "Mulai dari nol", supaya isian kembali ke awal. */
  const [putaran, setPutaran] = useState(0);
  const daftar = useRef<HTMLOListElement>(null);
  const maju = useRef<HTMLButtonElement>(null);
  const noJejak = jejak?.no;
  useEffect(() => { if (noJejak) maju.current?.focus(); }, [noJejak]);
  useEffect(() => { if (putaran) daftar.current?.querySelector('button')?.focus(); }, [putaran]);

  async function siap(): Promise<Rantai> {
    const h = await compile(solcBrowser, { 'Contoh.sol': kode }, true);
    if (!h.berhasil) throw new Error(h.galat.find((g) => g.tingkat === 'error')?.pesan);
    const sim = await Simulator.buat(CORE_BAWAAN);
    const akun: Record<string, Address> = { ...AKUN_CONTOH };
    for (const n of [siapkan, kontrak]) {
      if (n) akun[n] = await sim.deploy(h.kontrak[`Contoh.sol:${n}`], n === kontrak ? args.map((a) => (typeof a === 'string' && a.startsWith('@') ? akun[a.slice(1)] : a)) : []);
    }
    const ke = (n: string) => akun[n].toLowerCase();
    return {
      sim, akun, alamat: akun[kontrak], abi: h.kontrak[`Contoh.sol:${abiDari}`].abi,
      kontrak: Object.fromEntries([siapkan, kontrak].flatMap((n) => (n ? [[ke(n), h.kontrak[`Contoh.sol:${n}`]]] : []))),
      nama: Object.fromEntries(Object.keys(akun).map((n) => [ke(n), n])),
    };
  }

  async function jalankan(i: number, isian: string[]) {
    if (sibuk) return;
    setSibuk(true);
    setGalat('');
    try {
      const p = panggilan[i];
      const r = rantai ?? (await siap());
      setRantai(r);
      const f = r.abi.find((x): x is AbiFunction => x.type === 'function' && x.name === p.fungsi)!;
      const nilai = f.inputs.map((x, k) => ubahIsian(x, isian[k]));
      const { hasil, langkah } = await r.sim.telusuri(r.alamat, r.abi, p.fungsi, nilai, { dari: AKUN_CONTOH[p.dari ?? 'Ani'] });
      const sesuai = i === urutan && isian.every((x, k) => x.trim() === p.args?.[k]);
      setUrutan(sesuai ? urutan + 1 : -1);
      setJejak({ no: (jejak?.no ?? 0) + 1, judul: `${p.dari ?? 'Ani'} memanggil ${p.fungsi}(${isian.join(', ')})`, data: encodeFunctionData({ abi: r.abi, functionName: p.fungsi, args: nilai }), L: susunLangkah(langkah, r.kontrak, kode), hasil, tebak: sesuai ? p.tebak ?? [] : [], tanpaTebak: !sesuai && !!p.tebak });
      setPosisi(0);
      setTerjauh(0);
      setDijawab({});
    } catch (e) {
      setGalat(e instanceof Error ? e.message.split('\n')[0] : String(e));
    } finally {
      setSibuk(false);
    }
  }

  function ulang() {
    if (sibuk) return;
    setRantai(undefined);
    setJejak(undefined);
    setUrutan(0);
    setPutaran(putaran + 1);
    setGalat('');
  }

  const kartu: Kartu[] = !jejak || !rantai ? [] : rinci ? semuaLangkah(jejak.L, rantai.nama) : lipat(jejak.L, rantai.nama, tanpaSumber, ringkas);
  // Tebakan yang belum dijawab menahan langkah maju, supaya jawabannya tidak terlihat lebih dulu.
  const pagar = (jejak?.tebak ?? []).map((t) => ({ t, di: kartu.findIndex((k) => k.judul === t.sebelum) })).filter((x) => x.di > 0);
  const batas = Math.min(kartu.length - 1, ...pagar.filter(({ t }) => dijawab[t.tanya] === undefined).map((x) => x.di - 1));
  const soal = pagar.find((x) => x.di === posisi + 1)?.t;

  function ke(n: number) {
    const baru = Math.max(0, Math.min(n, batas));
    setPosisi(baru);
    setTerjauh(Math.max(terjauh, baru));
  }
  function gantiRinci() {
    if (!jejak || !rantai) return setRinci(!rinci);
    const baru = rinci ? lipat(jejak.L, rantai.nama, tanpaSumber, ringkas) : semuaLangkah(jejak.L, rantai.nama);
    const cari = (n: number) => Math.max(0, baru.findIndex((k) => k.sampai >= kartu[n].sampai));
    setPosisi(cari(posisi));
    setTerjauh(cari(terjauh));
    setRinci(!rinci);
  }
  function tombolPanah(e: KeyboardEvent) {
    if ((e.target as HTMLElement).matches('input') || !jejak) return;
    if (e.key === 'ArrowRight') ke(posisi + 1);
    else if (e.key === 'ArrowLeft') ke(posisi - 1);
    else return;
    e.preventDefault();
  }

  const k = kartu[posisi];
  const L = jejak?.L;
  const aktif = k && L?.[k.sampai];
  const jumlahGas = kartu.slice(0, posisi + 1).reduce((s, x) => s + x.gas, 0);
  // Kode bantu tidak punya baris sendiri, jadi sorotan tetap di baris yang membutuhkannya.
  const letak = aktif && (aktif.sumber ?? (aktif.bantu ? L!.slice(0, k.sampai).findLast((x) => x.bingkai === aktif.bingkai && x.sumber)?.sumber : undefined));

  return (
    <section className="penelusur" aria-label={`Penelusur ${kontrak}`} onKeyDown={tombolPanah}>
      <ol className="pn-panggilan" ref={daftar}>
        {panggilan.map((p, i) => <li key={`${putaran}:${i}`}><Form p={p} sibuk={sibuk} no={i + 1} utama={i === urutan && (!jejak || posisi === kartu.length - 1)} jalankan={(isian) => jalankan(i, isian)} /></li>)}
      </ol>
      <div className="pn-baris">
        {rantai && <button onClick={ulang} aria-disabled={sibuk}>Mulai dari nol</button>}
        <p className="pn-kabar" role="status">
          {sibuk ? 'Menjalankan...' : jejak ? `${jejak.judul}.${jejak.tanpaTebak ? ' Tebakan hanya muncul kalau panggilannya berurutan dan argumennya asli. Untuk mengulang, tekan "Mulai dari nol".' : ''}` : 'Belum ada jejak. Jalankan panggilan pertama.'}
        </p>
        {galat && <p role="alert" className="salah">{galat}</p>}
      </div>
      {jejak && (
        <p className="pn-data">
          Calldata: <code><b title="Selector">{jejak.data.slice(0, 10)}</b>{jejak.data.slice(10).match(/.{64}/g)?.map((x, i) => <span key={i} title={`Argumen, 32 byte ke-${i + 1}`}>{x}</span>)}</code>
        </p>
      )}

      {jejak && k && rantai && aktif && (
        <div className="pn-kemudi">
          <div className="pn-baris">
            <button onClick={() => ke(0)} aria-disabled={posisi === 0}>Ke awal</button>
            <button onClick={() => ke(posisi - 1)} aria-disabled={posisi === 0}>Mundur</button>
            <button ref={maju} className="utama" onClick={() => ke(posisi + 1)} aria-disabled={posisi >= batas}>Maju</button>
            <button onClick={() => ke(kartu.length)} aria-disabled={posisi >= batas}>Ke akhir</button>
            <label><input type="checkbox" checked={rinci} onChange={gantiRinci} /> Semua langkah</label>
          </div>
          <div className="pn-kartu" role="status">
            <p><b>{posisi + 1} dari {kartu.length}: {k.judul}</b> <small>{angka(k.gas)} gas, sejauh ini {angka(jumlahGas)}</small></p>
            <p>{k.arti}</p>
            {posisi === kartu.length - 1 && (
              <p className={jejak.hasil.berhasil ? 'benar' : 'salah'}>
                {jejak.hasil.berhasil
                  ? `Panggilan berhasil${jejak.hasil.nilai !== undefined ? `, hasilnya ${tulis(jejak.hasil.nilai, rantai.akun)}` : ''}. Total ${angka(Number(jejak.hasil.gas))} gas.`
                  : `Panggilan ditolak: ${jejak.hasil.sebab}. Total ${angka(Number(jejak.hasil.gas))} gas.`}
              </p>
            )}
          </div>
          {soal && <Tebakan key={soal.tanya} soal={soal} pilih={dijawab[soal.tanya]} jawab={(n) => { setDijawab({ ...dijawab, [soal.tanya]: n }); maju.current?.focus(); }} />}
        </div>
      )}

      <div className={`pn-isi ${jejak ? '' : 'pn-kosong'} ${tanpaSumber ? 'pn-tanpa-kode' : ''}`}>
        {tanpaSumber
          ? !jejak && <p>Kode Solidity-nya disembunyikan. Yang bisa kamu baca hanya opcode-nya.</p>
          : <Kode kode={kode} letak={letak} catatan={aktif && !letak ? 'Bagian ini buatan compiler, jadi tidak ada baris yang disorot.' : undefined} />}
        {jejak && L && k && rantai && aktif && (
          <>
            <div className="pn-daftar">
              <h3>{rinci ? 'Langkah' : 'Kartu'}</h3>
              <Daftar kartu={kartu} posisi={posisi} terjauh={terjauh} total={Number(jejak.hasil.gas)} dalam={(x) => L[x.sampai].dalam} ke={ke} />
            </div>
            <Keadaan L={L} kini={k.sampai} lalu={kartu[posisi - 1]?.sampai ?? -1} nama={rantai.nama} />
          </>
        )}
      </div>
    </section>
  );
}

function Form({ p, no, sibuk, utama, jalankan }: { p: Panggilan; no: number; sibuk: boolean; utama: boolean; jalankan: (isian: string[]) => void }) {
  const [isian, setIsian] = useState(p.args ?? []);
  return (
    <form onSubmit={(e) => { e.preventDefault(); jalankan(isian); }}>
      <span>{no}.</span> <code>{p.fungsi}(</code>
      {isian.map((v, i) => (
        <input key={i} value={v} aria-label={`Argumen ${i + 1} untuk ${p.fungsi}`} onChange={(e) => setIsian(isian.map((x, j) => (j === i ? e.target.value : x)))} />
      ))}
      <code>)</code>
      <button className={utama ? 'utama' : ''} aria-disabled={sibuk}>Jalankan <span className="pn-sr">{p.fungsi}</span></button>
    </form>
  );
}

function Tebakan({ soal, pilih, jawab }: { soal: Soal; pilih?: number; jawab: (n: number) => void }) {
  const uid = useId();
  const [sementara, setSementara] = useState<number>();
  const x = pilih === undefined ? undefined : soal.pilihan[pilih];
  return (
    <fieldset className="pn-tebak" disabled={x !== undefined}>
      <legend>Tebak dulu. {soal.tanya}</legend>
      {soal.pilihan.map((o, i) => (
        <label key={o.teks}><input type="radio" name={uid} checked={(pilih ?? sementara) === i} onChange={() => setSementara(i)} /> {o.teks}</label>
      ))}
      {x ? <p role="status"><b className={x.benar ? 'benar' : 'salah'}>{x.benar ? 'Benar.' : 'Belum tepat.'}</b> {x.alasan} Tekan "Maju" untuk melihatnya.</p>
        : <button onClick={() => sementara !== undefined && jawab(sementara)} aria-disabled={sementara === undefined}>Periksa tebakan</button>}
    </fieldset>
  );
}

function Kode({ kode, letak, catatan }: { kode: string; letak?: [number, number]; catatan?: string }) {
  const kotak = useRef<HTMLPreElement>(null);
  const mulai = letak?.[0];
  useEffect(() => {
    // Hanya menggulir kotak kodenya. scrollIntoView akan ikut menggulir halaman.
    const [luar, sorot] = [kotak.current, kotak.current?.querySelector('mark')];
    if (luar && sorot) luar.scrollTop += sorot.getBoundingClientRect().top - luar.getBoundingClientRect().top - luar.clientHeight / 3;
  }, [mulai]);
  return (
    <div className="pn-kode">
      <h3>Kode Solidity</h3>
      <pre ref={kotak} tabIndex={0} aria-label="Kode Solidity">
        {letak ? <>{kode.slice(0, letak[0])}<mark>{kode.slice(...letak)}</mark>{kode.slice(letak[1])}</> : kode}
      </pre>
      <p className="pn-catatan">{catatan}</p>
    </div>
  );
}

function Daftar({ kartu, posisi, terjauh, total, dalam, ke }: { kartu: Kartu[]; posisi: number; terjauh: number; total: number; dalam: (k: Kartu) => number; ke: (n: number) => void }) {
  const kotak = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const [luar, kini] = [kotak.current, kotak.current?.querySelector('[aria-current]')];
    if (!luar || !kini) return;
    const [l, i] = [luar.getBoundingClientRect(), kini.getBoundingClientRect()];
    if (i.top < l.top) luar.scrollTop += i.top - l.top;
    else if (i.bottom > l.bottom) luar.scrollTop += i.bottom - l.bottom;
  }, [posisi, kartu.length]);
  const sisa = kartu.length - 1 - terjauh;
  return (
    <>
      <ol ref={kotak}>
        {kartu.slice(0, terjauh + 1).map((k, i) => (
          <li key={k.dari} className={dalam(k) ? 'pn-dalam' : ''}>
            <button aria-current={i === posisi ? 'step' : undefined} onClick={() => ke(i)}>
              <span>{i + 1}. {k.judul}</span> <small>{angka(k.gas)}</small>
              <i aria-hidden="true" style={{ width: `${(k.gas / total) * 100}%` }} />
            </button>
          </li>
        ))}
      </ol>
      <p className="pn-catatan">{sisa > 0 ? `${sisa} lagi di depan. ` : ''}Garis di bawah nama menunjukkan bagian gasnya.</p>
    </>
  );
}

/** Keadaan sesudah kartu ini. Event opcode terbit sebelum berjalan, jadi hasilnya ada di langkah berikutnya. */
function Keadaan({ L, kini, lalu, nama }: { L: Langkah[]; kini: number; lalu: number; nama: Record<string, string> }) {
  const sesudah = L[kini + 1];
  const sebelum = L[lalu + 1];
  const acuan = sesudah ?? L[kini];
  const sama = sebelum?.bingkai === acuan.bingkai;
  const lama = sama ? sebelum.stack : [];
  const stack = sesudah?.stack ?? [];
  let tetap = 0;
  while (tetap < stack.length && stack[tetap] === lama[tetap]) tetap++;
  const memori = kataMemori(sesudah?.memori ?? new Uint8Array());
  const memoriLama = new Map((sama ? kataMemori(sebelum.memori) : []).map((m) => [m.letak, m.isi]));

  const slot = new Map<string, { pemilik: string; no: bigint; isi: bigint; baru: boolean }>();
  L.slice(0, kini + 1).forEach((x, i) => {
    if (x.lama === undefined) return;
    const no = x.stack.at(-1)!;
    const tulisan = x.op === 'SSTORE';
    slot.set(`${x.alamat}${no}`, { pemilik: x.alamat, no, isi: tulisan ? x.stack.at(-2)! : x.lama, baru: tulisan && i > lalu });
  });
  const t = (x: bigint) => tulisAngka(x, nama);
  const siapa = (a: string) => nama[a] ?? tulisAngka(BigInt(a));
  return (
    <div className="pn-keadaan">
      <p className={`pn-konteks ${acuan.alamat !== acuan.alamatKode ? 'pn-pinjam' : ''}`}>Kode milik <b>{siapa(acuan.alamatKode)}</b>, storage milik <b>{siapa(acuan.alamat)}</b></p>
      <p className="pn-catatan">Kuning berarti baru berubah.</p>
      <h3>Stack <small>paling atas di atas</small></h3>
      {stack.length === 0 ? <p className="pn-catatan">Kosong</p> : (
        <ol className="pn-stack">
          {stack.map((x, i) => <li key={i < tetap ? i : `${i}:${kini}`} className={i < tetap ? '' : 'pn-baru'} title={`0x${x.toString(16)}`}>{t(x)}</li>).reverse()}
        </ol>
      )}
      <h3>Memory <small>yang terisi</small></h3>
      {memori.length === 0 ? <p className="pn-catatan">Kosong</p> : (
        <dl>{memori.map((m) => <div key={m.letak} className={memoriLama.get(m.letak) === m.isi ? '' : 'pn-baru'} title={m.isi}><dt>{m.letak}</dt><dd>{t(BigInt(m.isi))}</dd></div>)}</dl>
      )}
      <h3>Storage <small>slot yang sudah disentuh</small></h3>
      {slot.size === 0 ? <p className="pn-catatan">Belum ada</p> : (
        <dl>{[...slot.values()].map((s) => <div key={`${s.pemilik}${s.no}`} className={s.baru ? 'pn-baru' : ''}><dt>{siapa(s.pemilik)}, slot {t(s.no)}</dt><dd>{t(s.isi)}</dd></div>)}</dl>
      )}
    </div>
  );
}
