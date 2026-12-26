import { useId, useState } from 'react';
import { AKSI, AKUN, ASET_ORDER, ISIAN_AWAL, kata, kepala, payload, SALAH, susun, TOKEN, varian, type Aksi, type Baris, type Isian, type Salah } from './payload';
import Tebak from './Tebak';
import './visual.css';

const TEBAKAN = [
  { teks: '116 byte', kabar: 'Belum tepat. abi.encode memberi 32 byte untuk setiap field, juga untuk bool dan uint8.' },
  { teks: '228 byte', kabar: 'Tepat. Kepala 4 byte, lalu tujuh kata: 4 + 7 x 32 = 228.' },
  { teks: '256 byte', kabar: 'Belum tepat. Kepala hanya 4 byte, bukan satu kata 32 byte.' },
];

interface Keadaan {
  aksi: Aksi;
  isian: Record<Aksi, Isian>;
  salah?: Salah;
  /** Indeks tebakan panjang aksi 1. Kosong berarti belum menebak. */
  tebakan?: number;
  /** 0 untuk kepala, n untuk kata ke-n. */
  sorot?: number;
}

export default function PenyusunPayload() {
  const [k, setK] = useState<Keadaan>({ aksi: 7, isian: ISIAN_AWAL });
  return <Tampilan {...k} ubah={(baru) => setK((lama) => ({ ...lama, ...baru }))} />;
}

/** Tampilan tanpa state sendiri, supaya tes bisa memeriksa tiap keadaan. */
export function Tampilan({ aksi, isian, salah, tebakan, sorot, ubah }: Keadaan & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  const terbuka = tebakan !== undefined;
  const info = AKSI.find((a) => a.no === aksi)!;
  const i = isian[aksi];
  const tutup = aksi === 1 && !terbuka;

  return (
    <section className="v13-akar" aria-label="Penyusun payload CoreWriter">
      <fieldset className="v13-pilih">
        <legend>Aksi</legend>
        {AKSI.filter((a) => terbuka || a.no === 7 || a.no === 1).map((a) => (
          <label key={a.no}>
            <input type="radio" name={`${uid}aksi`} checked={a.no === aksi} onChange={() => ubah({ aksi: a.no, salah: undefined, sorot: undefined })} /> {a.no}: {a.nama}
          </label>
        ))}
      </fieldset>
      {!terbuka && <p>{aksi === 7 ? 'Aksi 7 adalah contoh yang sudah jadi. Pilih aksi 1 untuk menebak panjang payload pesanan.' : 'Tebak panjangnya untuk membuka byte aksi 1, aksi lain, dan sakelar kesalahan.'}</p>}

      {tutup ? (
        <>
          <h3>Field aksi 1, berurutan</h3>
          <ol className="v13-nama">{info.field.map((f) => <li key={f}><code>{f}</code></li>)}</ol>
        </>
      ) : null}
      {aksi === 1 && <Tebak tanya="Berapa panjang seluruh payload aksi 1?" pilihan={TEBAKAN} terkunci={tebakan} onKunci={(t) => ubah({ tebakan: t })} />}
      {!tutup && (
        <Susunan aksi={aksi} i={i} salah={salah} sorot={sorot} terbuka={terbuka} ubah={ubah}
          ubahIsian={(kunci, nilai) => ubah({ isian: { ...isian, [aksi]: { ...i, [kunci]: nilai } } })} />
      )}

      <aside className="v13-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Hanya empat dari 16 aksi di tabel docs.</li>
          <li>Alamat memakai akun contoh.</li>
          <li>Tidak ada yang dikirim. Halaman ini hanya menyusun byte.</li>
        </ul>
      </aside>
    </section>
  );
}

function Susunan({ aksi, i, salah, sorot, terbuka, ubah, ubahIsian }: {
  aksi: Aksi; i: Isian; salah?: Salah; sorot?: number; terbuka: boolean;
  ubah: (k: Partial<Keadaan>) => void; ubahIsian: (kunci: string, nilai: string) => void;
}) {
  const uid = useId();
  const { baris, peringatan } = susun(aksi, i);
  const sah = baris.every((b) => b.mentah !== undefined);
  const panjang = 4 + 32 * baris.length;
  const segmen: { nama: string; dari: number; sampai: number; hex?: string }[] = [
    { nama: 'kepala', dari: 0, sampai: 3, hex: kepala(aksi) },
    ...baris.map((b, n) => ({ nama: b.nama, dari: 4 + 32 * n, sampai: 35 + 32 * n, hex: b.mentah === undefined ? undefined : kata(b.mentah) })),
  ];
  const galatDari = (kunci: string) => baris.find((b) => b.galat?.kunci === kunci)?.galat?.pesan;
  const sorotkan = (n: number) => ({
    type: 'button' as const,
    'aria-pressed': sorot === n,
    onClick: () => ubah({ sorot: n }),
    onFocus: () => ubah({ sorot: n }),
    onMouseEnter: () => ubah({ sorot: n }),
  });

  function teks(kunci: string, label: string) {
    const galat = galatDari(kunci);
    return (
      <label className="v13-isian">{label}
        <input value={i[kunci]} onChange={(e) => ubahIsian(kunci, e.target.value)} inputMode="decimal" autoComplete="off"
          aria-invalid={!!galat} aria-describedby={galat ? `${uid}${kunci}` : undefined} />
        {galat && <span id={`${uid}${kunci}`} className="v13-galat">{galat}</span>}
      </label>
    );
  }
  const pilih = (kunci: string, label: string, opsi: [nilai: string, teks: string][]) => (
    <label className="v13-isian">{label}
      <select value={i[kunci]} onChange={(e) => ubahIsian(kunci, e.target.value)}>
        {opsi.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <div className="v13-form" role="group" aria-label={`Isian aksi ${aksi}`}>
        {aksi === 7 && <>{teks('usd', 'Jumlah (USD)')}{pilih('toPerp', 'Arah', [['1', 'ke perp'], ['0', 'ke spot']])}</>}
        {aksi === 6 && <>
          {pilih('tujuan', 'Penerima', Object.keys(AKUN).map((a) => [a, a]))}
          {pilih('token', 'Token', Object.entries(TOKEN).map(([n, t]) => [n, `${n}: ${t}`]))}
          {teks('jumlah', 'Jumlah')}
        </>}
        {aksi === 11 && <>{pilih('pasar', 'Pasar', [['spot', 'spot'], ['perp', 'perp']])}{teks('index', 'Index')}{teks('cloid', 'cloid')}</>}
        {aksi === 1 && <>
          {pilih('aset', 'Aset', Object.entries(ASET_ORDER).map(([id, a]) => [id, `${a.nama}, szDecimals ${a.sz}`]))}
          {pilih('sisi', 'Sisi', [['1', 'beli'], ['0', 'jual']])}
          {teks('harga', 'Harga')}
          {teks('ukuran', 'Ukuran')}
          {pilih('reduce', 'Reduce-only', [['0', 'tidak'], ['1', 'ya']])}
          {pilih('tif', 'TIF', [['1', 'ALO'], ['2', 'GTC'], ['3', 'IOC']])}
          {teks('cloid', 'cloid')}
        </>}
      </div>

      <div role="status">
        {peringatan.length > 0 && (
          <div className="v13-awas">
            <p><strong>Peringatan: HyperCore akan menolaknya, dan CoreWriter tetap menerima.</strong></p>
            <p>Sebabnya: {peringatan.join(', ')}.</p>
          </div>
        )}
      </div>

      <p className="v13-panjang" role="status">Aksi {aksi}: {panjang} byte = 4 + {baris.length} x 32</p>
      {sah ? (
        <div className="v13-byte" role="group" aria-label="Byte payload. Pilih satu potongan untuk menyorot field-nya.">
          <span className="v13-hex">0x</span>
          {segmen.map((s, n) => (
            <button key={s.nama} {...sorotkan(n)} aria-label={`byte ${s.dari} sampai ${s.sampai}, ${s.nama}`}><Hex hex={s.hex!} /></button>
          ))}
          <p className="v13-suara">Payload lengkap: {payload(aksi, baris)}</p>
        </div>
      ) : <p>Payload lengkap muncul sesudah semua isian sah.</p>}

      <ol className="v13-baris">
        {segmen.map((s, n) => {
          const b: Baris | undefined = baris[n - 1];
          return (
            <li key={s.nama} className={sorot === n ? 'v13-sorot' : undefined} onMouseEnter={() => ubah({ sorot: n })}>
              <button {...sorotkan(n)}>{sorot === n && <span aria-hidden="true">▶ </span>}byte {s.dari}-{s.sampai}: <code>{s.nama}</code></button>
              {s.hex ? <p className="v13-hex"><Hex hex={s.hex} /></p> : <p className="v13-hex">belum ada</p>}
              {b ? (
                <p>{b.mentah !== undefined && <>mentah <code>{String(b.mentah)}</code>. </>}{b.arti}</p>
              ) : <p>versi <code>01</code>, lalu nomor aksi 3 byte <code>{kepala(aksi).slice(2)}</code> = {aksi}</p>}
            </li>
          );
        })}
      </ol>

      {terbuka && <Kesalahan aksi={aksi} i={i} baris={baris} sah={sah} salah={salah} ubah={ubah} />}
    </>
  );
}

/** Nol di depan diredupkan. Sisanya tebal. */
function Hex({ hex }: { hex: string }) {
  const sisa = hex.replace(/^0+(?=.)/, '');
  return <><span className="v13-nol">{hex.slice(0, hex.length - sisa.length)}</span><b>{sisa}</b></>;
}

function Kesalahan({ aksi, i, baris, sah, salah, ubah }: {
  aksi: Aksi; i: Isian; baris: Baris[]; sah: boolean; salah?: Salah; ubah: (k: Partial<Keadaan>) => void;
}) {
  const uid = useId();
  const daftar = SALAH[aksi];
  if (!daftar.length) return <p>Aksi 6 tidak punya sakelar kesalahan. Coba aksi 7, 11, atau 1.</p>;
  const dipilih = daftar.find((s) => s.id === salah);
  const v = dipilih && sah ? varian(dipilih.id, aksi, i, baris) : undefined;
  return (
    <>
      <fieldset className="v13-pilih v13-sakelar">
        <legend>Coba satu kesalahan</legend>
        <label><input type="radio" name={`${uid}salah`} checked={!dipilih} onChange={() => ubah({ salah: undefined })} /> tanpa kesalahan</label>
        {daftar.map((s) => (
          <label key={s.id}><input type="radio" name={`${uid}salah`} checked={s === dipilih} onChange={() => ubah({ salah: s.id })} /> {s.nama}</label>
        ))}
      </fieldset>
      <div role="status">
        {dipilih && !sah && <p>Perbaiki isian dulu.</p>}
        {v && (
          <div className="v13-varian">
            <p><strong>Dibaca HyperCore:</strong> {v.dibaca}</p>
            <p>Panjang {v.panjang} byte.</p>
            <ol>
              {v.segmen.map((s) => (
                <li key={s.nama} className={s.ubah ? 'v13-berubah' : undefined}>
                  <span>{s.nama}{s.ubah && <strong> (berubah)</strong>}</span>
                  <span className="v13-hex"><Hex hex={s.hex} /></span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
      <p>Semua varian ini tetap memberi transaksi yang berhasil.</p>
    </>
  );
}
