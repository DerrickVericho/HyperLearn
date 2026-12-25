import { useEffect, useRef, useState, type CSSProperties, type SubmitEvent } from 'react';
import { cekHarga, cekUkuran, jalankanBlok, kategori, sebutAksi, sebutHasil, terbaik, tulisHarga, urutKategori, type Aksi, type Book, type Hasil, type Sisi } from './book';
import { FormOrder, kurangiGerak, Pilihan, type IsianOrder } from './kontrol';
import Tangga from './Tangga';

export interface Kartu { kunci: number; aksi: Aksi }
const NAMA_KATEGORI = { 1: 'tanpa GTC atau IOC', 2: 'cancel', 3: 'GTC atau IOC' };
const MAKS = 8;

/** Daftar aksi menurut urutan datang, beserta formulir untuk menambah aksi. */
export function Susun({ book, kartu, ganti, isian, gantiIsian }: {
  book: Book; kartu: Kartu[]; ganti: (k: Kartu[]) => void; isian: IsianOrder; gantiIsian: (i: IsianOrder) => void;
}) {
  const [jenis, setJenis] = useState<Aksi['jenis']>('order');
  const [idPilihan, setId] = useState(0);
  const [galat, setGalat] = useState('');
  const daftar = useRef<HTMLOListElement>(null);
  const bisaCancel = book.order.filter((o) => o.pemilik !== 'Pasar');
  const target = bisaCancel.find((o) => o.id === idPilihan) ?? bisaCancel[0];

  function tambah(e: SubmitEvent) {
    e.preventDefault();
    // Isian yang bukan angka ditolak di sini. Tick, lot, dan minimum tetap diperiksa saat aksi mendapat giliran.
    const salah = jenis === 'order' ? [cekUkuran(isian.ukuran), cekHarga(isian.harga)].find((c) => c.tolak?.kode === 'Format') : undefined;
    setGalat(salah?.tolak?.pesan ?? '');
    if (salah) return;
    const aksi: Aksi = jenis === 'order' ? { jenis, ...isian } : jenis === 'cancel' ? { jenis, pemilik: target.pemilik, id: target.id } : { jenis, pemilik: 'Kamu' };
    ganti([...kartu, { kunci: Math.max(-1, ...kartu.map((k) => k.kunci)) + 1, aksi }]);
  }
  function geser(i: number, arah: 1 | -1) {
    const j = i + arah;
    if (j < 0 || j >= kartu.length) return;
    const baru = [...kartu];
    [baru[i], baru[j]] = [baru[j], baru[i]];
    ganti(baru);
  }
  return (
    <div>
      <h3>Aksi menurut urutan datang</h3>
      {kartu.length === 0 && <p>Pilih skenario di atas, atau tambahkan aksi sendiri.</p>}
      <ol className="ob-susun" ref={daftar} tabIndex={-1} aria-label="Aksi menurut urutan datang">
        {kartu.map(({ kunci, aksi }, i) => (
          <li key={kunci}>
            <span>{i + 1}. {sebutAksi(aksi)}</span>
            <span className="ob-tombol">
              {/* aria-disabled, bukan disabled, supaya fokus keyboard tidak hilang di ujung daftar */}
              <button aria-disabled={i === 0} aria-label={`Naik, aksi ${i + 1}`} onClick={() => geser(i, -1)}>Naik</button>
              <button aria-disabled={i === kartu.length - 1} aria-label={`Turun, aksi ${i + 1}`} onClick={() => geser(i, 1)}>Turun</button>
              <button aria-label={`Hapus, aksi ${i + 1}`} onClick={() => { ganti(kartu.filter((k) => k.kunci !== kunci)); daftar.current?.focus(); }}>Hapus</button>
            </span>
          </li>
        ))}
      </ol>
      <h3>Tambah aksi</h3>
      <form className="ob-form" onSubmit={tambah}>
        <Pilihan label="Jenis" nilai={jenis} opsi={[['order', 'Order'], ['cancel', 'Cancel'], ['leverage', 'Ubah leverage']]} ganti={setJenis} />
        {jenis === 'order' && <FormOrder isian={isian} ganti={gantiIsian} />}
        {jenis === 'cancel' && (target ? (
          <label className="ob-isian">
            <span>Order yang dibatalkan pemiliknya</span>
            <select value={target.id} onChange={(e) => setId(Number(e.target.value))}>
              {bisaCancel.map((o) => <option key={o.id} value={o.id}>#{o.id} {o.pemilik}, {o.sisi} di {tulisHarga(o.harga)}</option>)}
            </select>
          </label>
        ) : <p>Book ini hanya berisi level gabungan dari pasar, jadi belum ada order yang bisa dibatalkan.</p>)}
        {jenis === 'leverage' && <p>Aksi non-order. Book tidak berubah, tetapi aksinya tetap mendapat giliran.</p>}
        {galat && <p role="alert" className="ob-galat">{galat}</p>}
        <button disabled={kartu.length >= MAKS || (jenis === 'cancel' && !target)}>Tambah ke blok</button>
        {kartu.length >= MAKS && <p>Maksimal {MAKS} aksi.</p>}
      </form>
    </div>
  );
}

const harga = (b: Book, sisi: Sisi) => {
  const h = terbaik(b, sisi);
  return h === undefined ? 'kosong' : tulisHarga(h);
};
const teks = (h: Hasil) => sebutHasil(h).join(' ');

/** Jalankan aksi dua kali. Tahap 0: kartu di urutan datang. Tahap 1: kartu pindah ke urutan kategori. Tahap 2: hasil. */
export default function Blok({ book, aksi, skala }: { book: Book; aksi: Aksi[]; skala: number }) {
  const [tahap, setTahap] = useState<0 | 1 | 2>();
  const judul = useRef<HTMLHeadingElement>(null);
  const urut = urutKategori(aksi);
  const sama = urut.every((x, i) => x === i);
  const mulai = tahap !== undefined;

  useEffect(() => {
    if (tahap === undefined || tahap === 2) return;
    const t = setTimeout(() => setTahap(tahap === 0 ? 1 : 2), tahap === 0 ? 700 : 900 + 150 * aksi.length);
    return () => clearTimeout(t);
  }, [tahap, aksi.length]);
  useEffect(() => {
    if (mulai) judul.current?.scrollIntoView({ block: 'start', behavior: kurangiGerak() ? 'auto' : 'smooth' });
  }, [mulai]);

  const datang = tahap === 2 ? jalankanBlok(book, aksi) : undefined;
  const hl = tahap === 2 ? jalankanBlok(book, urut.map((i) => aksi[i])) : undefined;
  const beda = (i: number) => datang && hl && teks(datang.hasil[i]) !== teks(hl.hasil[urut.indexOf(i)]);

  const kolom = (nama: string, urutan: number[], hasil?: { book: Book; hasil: Hasil[] }) => (
    <div>
      <h4>{nama}</h4>
      <ol className={`ob-kartu${hasil ? '' : ' ob-geser'}`} style={{ '--n': aksi.length } as CSSProperties}>
        {urutan.map((i, tempat) => (
          <li key={i} style={{ '--pos': tahap === 0 ? i : tempat } as CSSProperties}>
            <span className="ob-nomor" aria-hidden="true">{i + 1}</span>
            <div>
              <b>{sebutAksi(aksi[i])}</b>
              <small>Datang ke-{i + 1}, kategori {kategori(aksi[i])}: {NAMA_KATEGORI[kategori(aksi[i])]}</small>
              {hasil && <p>{teks(hasil.hasil[tempat])} {beda(i) && <mark>Hasilnya beda</mark>}</p>}
            </div>
          </li>
        ))}
      </ol>
      {hasil && (
        <>
          <p className="ob-bbo">Best bid <b>{harga(hasil.book, 'beli')}</b>, best ask <b>{harga(hasil.book, 'jual')}</b></p>
          <Tangga order={hasil.book.order} skala={skala} ringkas />
        </>
      )}
    </div>
  );

  return (
    <div className="ob-blok">
      <button className="ob-utama" disabled={!aksi.length || tahap === 0 || tahap === 1} onClick={() => setTahap(sama || kurangiGerak() ? 2 : 0)}>
        {tahap === 2 ? 'Jalankan lagi' : 'Jalankan blok'}
      </button>
      {mulai && (
        <>
          <h3 ref={judul}>Blok yang sama, dua urutan</h3>
          <p role="status">
            {tahap < 2 ? 'Mengurutkan aksi menurut kategori...'
              : sama ? 'Blok selesai. Urutan datang sudah sesuai kategori, jadi hasilnya sama.'
              : 'Blok selesai. Eksekusi berjalan dari kartu paling atas ke bawah.'}
          </p>
          <div className="ob-dua ob-banding">
            {kolom('Urutan datang', aksi.map((_, i) => i), datang)}
            {kolom('Urutan Hyperliquid', urut, hl)}
          </div>
        </>
      )}
    </div>
  );
}
