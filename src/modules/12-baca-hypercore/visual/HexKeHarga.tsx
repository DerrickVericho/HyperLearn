import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { alamatOracle, ASET, belah, delapanDesimal, hexRekaman, LABEL_REKAMAN, meleset, rumus, tulis, type Aset, type Jenis, type Salah } from './harga';
import { bacaIndex, panggilOracle, type Hasil, type Jaringan } from './panggil';
import Tebak from './Tebak';
import './visual.css';

const TEBAKAN = [
  { teks: '15.801,1', kabar: 'Belum tepat. 15.801,1 memakai szDecimals BTC (5) untuk ETH, padahal szDecimals ETH 4.' },
  { teks: '1.580,11', kabar: 'Tepat. 158011 / 10^(6 - 4) = 1.580,11.' },
  { teks: '15,8011', kabar: 'Belum tepat. 15,8011 memakai rumus spot, 10^(8 - 4), padahal ETH di sini perp.' },
];

interface Keadaan extends Salah {
  id: string;
  /** Indeks tebakan harga ETH. Kosong berarti belum menebak. */
  tebakan?: number;
}

export default function HexKeHarga() {
  const [k, setK] = useState<Keadaan>({ id: 'btc' });
  return <Tampilan {...k} ubah={(baru) => setK((lama) => ({ ...lama, ...baru }))} />;
}

/** Tampilan tanpa state sendiri, supaya tes bisa memeriksa tiap keadaan. */
export function Tampilan({ id, tebakan, sz5, tukar, ubah }: Keadaan & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  const terbuka = tebakan !== undefined;
  const pilihan = terbuka ? ASET : ASET.slice(0, 2);
  const aset = pilihan.find((a) => a.id === id) ?? ASET[0];
  const hex = hexRekaman(aset);
  const mentah = BigInt(`0x${hex}`);
  const tebakDulu = aset.id === 'eth' && !terbuka;

  return (
    <section className="v12-akar" aria-label="Dari hex ke harga">
      <fieldset className="v12-pilih">
        <legend>Aset</legend>
        {pilihan.map((a) => (
          <label key={a.id}><input type="radio" name={`${uid}aset`} checked={a === aset} onChange={() => ubah({ id: a.id })} /> {a.nama}</label>
        ))}
      </fieldset>
      {!terbuka && <p>{aset.id === 'btc' ? 'BTC adalah contoh yang sudah jadi. Pilih ETH perp untuk menebak harganya. Aset lain terbuka sesudah menebak.' : 'Tebak harganya untuk membuka langkah 3 dan 4, aset lain, dan panggilan asli.'}</p>}
      <p><small>Data: {LABEL_REKAMAN}, mainnet.</small></p>

      <Langkah hex={hex} jenis={aset.jenis} index={aset.index} sz={aset.sz} token={aset.token} tutup={tebakDulu}>
        {aset.id === 'eth' && (
          <>
            <Tebak tanya="Berapa harga ETH?" pilihan={TEBAKAN.map((t) => t.teks)} terkunci={tebakan} onKunci={(i) => ubah({ tebakan: i })} />
            <div role="status" className="v12-kabar">{terbuka && <p>{TEBAKAN[tebakan].kabar}</p>}</div>
          </>
        )}
      </Langkah>

      {terbuka && (
        <>
          <fieldset className="v12-sakelar">
            <legend>Coba buat salah</legend>
            <label><input type="checkbox" checked={!!sz5} onChange={(e) => ubah({ sz5: e.target.checked })} /> pakai szDecimals 5 untuk semua</label>
            <label><input type="checkbox" checked={!!tukar} onChange={(e) => ubah({ tukar: e.target.checked })} /> tukar rumus perp dan spot</label>
          </fieldset>
          <div role="status">
            {(sz5 || tukar) && <Banding aset={aset} mentah={mentah} sz5={sz5} tukar={tukar} />}
          </div>
          <Panggil />
        </>
      )}

      <aside className="v12-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Kontrak tidak menyimpan harga sebagai pecahan. Ia memakai bilangan bulat 8 desimal, seperti di langkah 4.</li>
          <li>Rekaman hanya memuat delapan aset.</li>
          <li>Harga dari panggilan asli adalah harga saat diklik, bukan harga yang akan dilihat transaksimu.</li>
        </ul>
      </aside>
    </section>
  );
}

function Banding({ aset, mentah, sz5, tukar }: Salah & { aset: Aset; mentah: bigint }) {
  const benar = tulis(mentah, rumus(aset.jenis, aset.sz).desimal);
  const keliru = meleset(mentah, aset.jenis, aset.sz, { sz5, tukar });
  const r = rumus(aset.jenis, aset.sz, { sz5, tukar });
  return (
    <>
      <dl className="v12-banding">
        <div><dt>Benar</dt><dd>{benar}</dd></div>
        <div className={keliru.kali ? 'v12-salah' : undefined}>
          <dt>{keliru.kali ? 'Salah' : 'Dengan sakelar ini'}</dt>
          <dd>{keliru.harga}</dd>
          <dd className="v12-kali">{keliru.kali ? `${keliru.kali} dari yang benar` : 'kebetulan benar'}</dd>
        </div>
      </dl>
      <p>Yang dihitung: <code>{`${mentah} / 10^(${r.dasar} - ${r.sz})`}</code>. Tidak ada error, hanya angkanya yang lain.</p>
      {aset.id === 'sol' && sz5 && !tukar && <p>{keliru.harga} mirip harga BTC (49.462), jadi angka yang salah ini bisa terlihat wajar.</p>}
    </>
  );
}

/** Empat langkah dari 32 byte ke harga. `tutup` menahan langkah 3 dan 4. */
function Langkah({ hex, jenis, index, sz, token, tutup, children }: {
  hex: string; jenis: Jenis; index: number; sz: number; token?: number; tutup?: boolean; children?: React.ReactNode;
}) {
  const [nol, sisa] = belah(hex);
  const mentah = BigInt(`0x${hex}`);
  const r = rumus(jenis, sz);
  return (
    <>
      <ol className="v12-langkah">
        <li>
          <h3>Jawaban <code>{alamatOracle(jenis)}({index})</code>: 32 byte</h3>
          <p className="v12-suara">{`0x${hex}`}. {nol.length} nol di depan, lalu {sisa}.</p>
          <div className="v12-hex" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => {
              const potong = hex.slice(i * 8, i * 8 + 8);
              const n = Math.max(0, Math.min(8, nol.length - i * 8));
              return <span key={i}>{n > 0 && <span className="v12-nol">{potong.slice(0, n)}</span>}{n < 8 && <b>{potong.slice(n)}</b>}</span>;
            })}
          </div>
          <p><small>{nol.length} nol di depan hanya pengisi. Yang berarti: <code className="v12-isi">{sisa}</code> (tebal dan bergaris bawah).</small></p>
        </li>
        <li>
          <h3>Angka mentah</h3>
          <p className="v12-angka">{String(mentah)}</p>
          <p><code>szDecimals</code> {sz}, dari <code>{jenis === 'perp' ? `0x80a(${index})` : `0x80c(${token})`}</code>{jenis === 'spot' && `, yaitu token dasar nomor ${token}`}.</p>
        </li>
        {children && <li className="v12-sisip">{children}</li>}
        {!tutup && (
          <>
            <li>
              <h3>Rumus {jenis}</h3>
              <p className="v12-angka">{`${mentah} / 10^(${r.dasar} - ${r.sz})`}</p>
              <p>Artinya koma digeser {r.desimal} tempat ke kiri.</p>
            </li>
            <li>
              <h3>Harga</h3>
              <p className="v12-angka v12-harga">{tulis(mentah, r.desimal)}</p>
              <p>8 desimal untuk Solidity: <code>{String(delapanDesimal(mentah, jenis, sz))}</code></p>
            </li>
          </>
        )}
      </ol>
    </>
  );
}

interface Panggilan { jaringan: Jaringan; index: number; jam: string; hasil: Hasil }

function Panggil() {
  const uid = useId();
  const [jaringan, setJaringan] = useState<Jaringan>('mainnet');
  const [isian, setIsian] = useState('0');
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState<'muat' | 'jeda'>();
  const [isi, setIsi] = useState<Panggilan>();
  const henti = useRef<AbortController>(null);
  useEffect(() => () => henti.current?.abort(), []);
  useEffect(() => {
    if (sibuk !== 'jeda') return;
    const t = setTimeout(() => setSibuk(undefined), 2000);
    return () => clearTimeout(t);
  }, [sibuk]);

  async function panggil(e: SubmitEvent) {
    e.preventDefault();
    if (sibuk) return;
    const index = bacaIndex(isian);
    if (index === undefined) return setGalat('Isi bilangan bulat 0 sampai 4294967295, tanpa titik, koma, atau tanda minus.');
    setGalat('');
    setSibuk('muat');
    const sinyal = (henti.current = new AbortController()).signal;
    const hasil = await panggilOracle(jaringan, index, sinyal);
    if (sinyal.aborted) return;
    setIsi({ jaringan, index, jam: new Date().toISOString().slice(11, 19), hasil });
    setSibuk('jeda');
  }

  return (
    <section className="v12-panggil" aria-label="Panggilan asli">
      <h3>Panggilan asli</h3>
      <form onSubmit={panggil} noValidate>
        <fieldset className="v12-pilih">
          <legend>Jaringan</legend>
          {(['mainnet', 'testnet'] as const).map((j) => (
            <label key={j}><input type="radio" name={`${uid}jaringan`} checked={jaringan === j} onChange={() => setJaringan(j)} /> {j}</label>
          ))}
        </fieldset>
        <label className="v12-index">Index perp
          <input value={isian} onChange={(e) => { setIsian(e.target.value); setGalat(''); }} inputMode="numeric" autoComplete="off" aria-invalid={!!galat} aria-describedby={`${uid}galat`} />
        </label>
        <button aria-disabled={!!sibuk} aria-describedby={`${uid}jeda`}>Panggil oracle sekarang</button>
      </form>
      <p id={`${uid}galat`} role="alert" className="v12-galat">{galat}</p>
      <p id={`${uid}jeda`}>
        <small>
          {sibuk === 'muat' ? 'Sedang memanggil. Tombol nonaktif sampai selesai.'
            : sibuk === 'jeda' ? 'Tombol aktif lagi dalam 2 detik, supaya tidak melewati batas permintaan.'
            : 'Dua eth_call ke RPC resmi, hanya membaca. Tidak ada wallet. Coba juga index 99999.'}
        </small>
      </p>
      <div role="status" aria-busy={sibuk === 'muat'}>
        {isi && <HasilPanggilan {...isi} />}
      </div>
    </section>
  );
}

export function HasilPanggilan({ jaringan, index, jam, hasil }: Panggilan) {
  const asal = <p><small>Perp {index} di {jaringan}, diambil {jam} UTC.</small></p>;
  const coin = (nama: string) => <p className="v12-coin">coin dari <code>0x80a</code>: <strong><bdi>{nama}</bdi></strong></p>;
  if (hasil.keadaan === 'berhasil') {
    return <>{asal}{coin(hasil.coin)}<Langkah hex={hasil.hex} jenis="perp" index={index} sz={hasil.sz} /></>;
  }
  if (hasil.keadaan === 'putus') {
    const aset = ASET.find((a) => a.jenis === 'perp' && a.index === index) ?? ASET[0];
    return (
      <>
        {asal}
        <div className="v12-kotakGalat">
          <p><strong>Tidak bisa menghubungi RPC.</strong> {hasil.sebab}</p>
        </div>
        {jaringan === 'testnet' ? <p>Rekaman di halaman ini hanya dari mainnet, dan nomor asetnya berbeda di testnet.</p> : <>
          <p>Sebagai gantinya, {aset.nama} di mainnet dari {LABEL_REKAMAN}.</p>
          <Langkah hex={hexRekaman(aset)} jenis="perp" index={aset.index} sz={aset.sz} />
        </>}
      </>
    );
  }
  return (
    <>
      {asal}
      {hasil.keadaan === 'nol' && coin(hasil.coin)}
      <div className="v12-kotakGalat">
        {hasil.keadaan === 'nol' ? <p><strong>Tidak ada harga.</strong> Oracle menjawab 32 byte berisi nol. Itu bukan harga 0 dolar.</p>
          : hasil.keadaan === 'ditolak' ? <p><strong>Precompile menolak:</strong> perp ini tidak ada di jaringan ini. Nomor yang pasti tidak ada, misalnya 99999, dijawab sama.</p>
          : <p><strong>Batas 100 permintaan per menit tercapai.</strong> Tunggu satu menit.</p>}
      </div>
    </>
  );
}
