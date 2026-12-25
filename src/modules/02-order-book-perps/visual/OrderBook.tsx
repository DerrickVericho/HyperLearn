import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import Blok, { Susun, type Kartu } from './Blok';
import {
  bookLatihan, dariL2, diDepan, jalankan, REKAMAN, sebutAksi, sebutHasil, SKENARIO, terapkan, terbaik, tulisHarga, tulisNilai, tulisRata, tulisUkuran,
  type Aksi, type Book, type Hasil, type Order,
} from './book';
import { FormOrder, kurangiGerak, Penyederhanaan, Pilihan, type IsianOrder } from './kontrol';
import Tangga, { skalaBook } from './Tangga';
import './visual.css';

interface Sumber { awal: Book; teks: string; snapshot: boolean }
const latihan = (awal = bookLatihan()): Sumber => ({ awal, teks: 'Book latihan dengan angka buatan.', snapshot: false });
const waktuUtc = (ms: number) =>
  `${new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'medium', timeZone: 'UTC' }).format(ms)} UTC`;

type Mode = 'biasa' | 'blok';

const ISIAN_AWAL: IsianOrder = { pemilik: 'Kamu', sisi: 'beli', tipe: 'GTC', harga: '68.82', ukuran: '6' };

export default function OrderBook({ mulai = 'biasa' }: { mulai?: Mode }) {
  const [mode, setMode] = useState<Mode>(mulai);
  const [sumber, setSumber] = useState(() => latihan());
  const [book, setBook] = useState(sumber.awal);
  const [isian, setIsian] = useState(ISIAN_AWAL);
  const [riwayat, setRiwayat] = useState<Hasil[]>([]);
  const [tadi, setTadi] = useState<Order[]>();
  const [putar, setPutar] = useState<{ awal: Order[]; hasil: Hasil; k: number }>();
  const [kartu, setKartu] = useState<Kartu[]>([]);
  const [muat, setMuat] = useState(false);
  const [galat, setGalat] = useState('');
  const kotakHasil = useRef<HTMLDivElement>(null);

  // Putar match satu order antre per langkah. Makin banyak langkah, makin singkat tiap langkahnya.
  useEffect(() => {
    if (!putar) return;
    const n = putar.hasil.langkah.length;
    const jeda = putar.k === 0 ? 350 : Math.min(900, 5000 / n);
    const t = setTimeout(() => setPutar(putar.k < n ? { ...putar, k: putar.k + 1 } : undefined), jeda);
    return () => clearTimeout(t);
  }, [putar]);

  function pakai(s: Sumber, harga: string, kartuBaru: Kartu[] = []) {
    setSumber(s);
    setBook(s.awal);
    setIsian({ ...ISIAN_AWAL, harga });
    setRiwayat([]);
    setTadi(undefined);
    setPutar(undefined);
    setKartu(kartuBaru);
    setGalat('');
  }
  function pakaiL2(data: unknown, asal: string) {
    const { book, waktu } = dariL2(data);
    pakai({ awal: book, teks: `${asal}, ${waktuUtc(waktu)}.`, snapshot: true }, tulisHarga(terbaik(book, 'jual')!));
  }
  async function muatAsli() {
    setMuat(true);
    setGalat('');
    try {
      const r = await fetch('https://api.hyperliquid.xyz/info', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'l2Book', coin: 'HYPE' }),
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw new Error(`API menjawab ${r.status}`);
      pakaiL2(await r.json(), 'Snapshot HYPE asli');
    } catch (e) {
      const sebab = e instanceof DOMException && e.name === 'TimeoutError' ? 'tidak ada jawaban dalam 5 detik'
        : e instanceof TypeError ? 'jaringan tidak tersambung' : (e as Error).message;
      setGalat(`Book asli gagal dimuat: ${sebab}. Book yang sekarang tidak berubah. Kamu bisa memakai snapshot rekaman.`);
    } finally {
      setMuat(false);
    }
  }

  function kirim(aksi: Aksi) {
    const r = jalankan(book, aksi);
    setGalat('');
    setTadi(book.order);
    setBook(r.book);
    setRiwayat([r.hasil, ...riwayat]);
    setPutar(r.hasil.langkah.length && !kurangiGerak() ? { awal: book.order, hasil: r.hasil, k: 0 } : undefined);
    if (aksi.jenis === 'cancel') kotakHasil.current?.focus(); // tombol cancel ikut hilang bersama ordernya
  }
  function submit(e: SubmitEvent) {
    e.preventDefault();
    kirim({ jenis: 'order', ...isian });
  }

  const [terakhir, ...lama] = riwayat;
  const selesai = putar?.hasil.langkah.slice(0, putar.k) ?? [];
  // Selama animasi, daftar ini menampilkan keadaan sebelum match, sama seperti book di sebelahnya.
  const bookTampil = putar ? { ...book, order: putar.awal } : book;
  const milikku = bookTampil.order.filter((o) => o.pemilik === 'Kamu');
  const skala = Math.max(skalaBook(sumber.awal.order), skalaBook(book.order));
  const habis = sumber.snapshot && terakhir?.aksi.jenis === 'order' && terakhir.langkah.length > 0
    && terbaik(book, terakhir.aksi.sisi === 'beli' ? 'jual' : 'beli') === undefined;

  return (
    <section className="ob-akar" aria-label={mulai === 'blok' ? 'Simulasi satu blok' : 'Simulasi order book'}>
      <div className="ob-atas">
        <Pilihan label="Mode" nilai={mode} opsi={[['biasa', 'Biasa'], ['blok', 'Satu blok']]} ganti={(m) => { setMode(m); setPutar(undefined); }} />
        <div className="ob-tombol">
          <button onClick={() => pakai(latihan(), '68.82')} disabled={muat}>Reset book latihan</button>
          <button onClick={muatAsli} disabled={muat}>{muat ? 'Memuat...' : 'Muat book HYPE asli'}</button>
          <button onClick={() => pakaiL2(REKAMAN, 'Snapshot rekaman')} disabled={muat}>Muat snapshot rekaman</button>
        </div>
      </div>
      {galat && <p role="alert" className="ob-galat">{galat}</p>}
      {mode === 'blok' && (
        <div className="ob-tombol ob-skenario" role="group" aria-label="Skenario satu blok">
          <span>Skenario</span>
          {SKENARIO.map((s) => (
            <button key={s.nama} disabled={muat} onClick={() => pakai(latihan(s.book()), '68.82', s.aksi.map((aksi, kunci) => ({ kunci, aksi })))}>{s.nama}</button>
          ))}
        </div>
      )}

      <div className="ob-dua">
        <div>
          <h3>{mode === 'blok' ? 'Book sebelum blok' : 'Book HYPE'}</h3>
          <p className="ob-sumber" role="status">{sumber.teks} Order di sini tidak pernah dikirim ke Hyperliquid.</p>
          <Tangga
            order={putar ? terapkan(putar.awal, selesai) : book.order}
            tadi={putar || mode === 'blok' ? undefined : tadi}
            skala={skala}
            langkah={selesai.at(-1)}
            baru={putar || mode === 'blok' ? undefined : terakhir?.antre?.id}
            masuk={putar && {
              teks: sebutAksi(putar.hasil.aksi),
              diminta: putar.hasil.diminta,
              sisa: putar.hasil.diminta - selesai.reduce((t, l) => t + (l.jenis === 'fill' ? l.ukuran : 0), 0),
            }}
          />
        </div>

        {mode === 'blok' ? <Susun book={book} kartu={kartu} ganti={setKartu} isian={isian} gantiIsian={setIsian} /> : (
          <div>
            <h3>Kirim order</h3>
            <form className="ob-form" onSubmit={submit}>
              <FormOrder isian={isian} ganti={setIsian} />
              <button className="ob-utama">Kirim order</button>
            </form>
            <div role="status" tabIndex={-1} ref={kotakHasil} className="ob-hasil">
              {/* Hasil menunggu animasi selesai, supaya jawabannya tidak mendahului yang terlihat di book. */}
              {putar ? <p>Mencocokkan order...</p> : terakhir ? <HasilLengkap h={terakhir} /> : <p>Tulis tebakanmu dulu, lalu kirim.</p>}
              {habis && !putar && <p>Semua level yang dimuat habis. Book asli mungkin masih lebih dalam.</p>}
            </div>
            <h3>Ordermu yang antre</h3>
            {milikku.length === 0 && <p>Belum ada.</p>}
            <ul className="ob-milikku">
              {milikku.map((o) => {
                const depan = diDepan(bookTampil, o);
                return (
                  <li key={o.id}>
                    <span>
                      #{o.id} {o.sisi} {tulisUkuran(o.sisa)} di {tulisHarga(o.harga)}
                      <small>{depan ? `Di depanmu: ${tulisUkuran(depan)} HYPE` : 'Paling depan di harga ini'}</small>
                    </span>
                    <button aria-disabled={!!putar} onClick={() => { if (!putar) kirim({ jenis: 'cancel', pemilik: 'Kamu', id: o.id }); }}>Cancel #{o.id}</button>
                  </li>
                );
              })}
            </ul>
            {lama.length > 0 && (
              <details>
                <summary>Aksi sebelumnya ({lama.length})</summary>
                <ol className="ob-riwayat" reversed>
                  {lama.map((h, i) => <li key={lama.length - i}><b>{sebutAksi(h.aksi)}</b><br />{sebutHasil(h).join(' ')}</li>)}
                </ol>
              </details>
            )}
          </div>
        )}
      </div>
      {/* key: hasil lama dibuang setiap kali book atau daftar aksi berubah */}
      {mode === 'blok' && <Blok key={JSON.stringify([kartu, book])} book={book} aksi={kartu.map((k) => k.aksi)} skala={skala} />}

      <Penyederhanaan>
        <li>Satu blok berisi satu bundle. Blok asli bisa berisi beberapa.</li>
        <li>Satu aksi berisi satu order. Di Hyperliquid, satu aksi bisa membawa banyak order, dan satu GTC atau IOC saja membuat seluruh aksi masuk kategori 3.</li>
        <li>Tanpa margin, fee, priority fee, modify, order yang menunggu harga tertentu (trigger), order yang hanya boleh mengecilkan posisi (reduce-only), dan batas harga terhadap oracle.</li>
        <li>Urutan datang di layar dianggap sama dengan urutan usulan proposer.</li>
        <li>Nilai minimum $10 dihitung dari harga limit, dan sisa GTC di bawah $10 tetap antre. Docs tidak merinci keduanya.</li>
        <li>Pada snapshot, satu level dianggap satu order, karena API tidak memberi ukuran setiap order.</li>
      </Penyederhanaan>
    </section>
  );
}

function HasilLengkap({ h }: { h: Hasil }) {
  const judul = <p className="ob-aksi">{sebutAksi(h.aksi)}</p>;
  if (h.aksi.jenis !== 'order') return <>{judul}<p>{sebutHasil(h).join(' ')}</p></>;
  const fill = h.langkah.filter((l) => l.jenis === 'fill');
  const desimal = Math.max(2, ...fill.map((l) => tulisHarga(l.harga).split('.')[1].length)); // harga satu tabel sama panjang
  const sendiri = h.langkah.filter((l) => l.jenis === 'batal-sendiri');
  return (
    <>
      {judul}
      {h.tolak && <p><strong className="ob-galat">Ditolak: <code>{h.tolak.kode}</code></strong><br />{h.tolak.pesan}</p>}
      {sendiri.map((l) => <p key={l.id}>#{l.id} dibatalkan tanpa fill, karena pemiliknya sama.</p>)}
      {fill.length > 0 && (
        <>
          <table>
            <thead><tr><th>Lawan</th><th>Ukuran</th><th>Harga</th></tr></thead>
            <tbody>{fill.map((l) => <tr key={l.id}><td>#{l.id} {l.pemilik}</td><td>{tulisUkuran(l.ukuran)}</td><td>{tulisHarga(l.harga, desimal)}</td></tr>)}</tbody>
          </table>
          <dl>
            <div><dt>Terisi</dt><dd>{tulisUkuran(h.terisi)} dari {tulisUkuran(h.diminta)}</dd></div>
            <div><dt>Harga rata-rata</dt><dd>{tulisRata(h)}</dd></div>
            <div><dt>Nilai</dt><dd>{tulisNilai(((h.nilai + 5_000n) / 10_000n) * 10_000n)} USDC</dd></div>
          </dl>
        </>
      )}
      {h.antre && (
        <p>
          {fill.length ? 'Sisa ' : ''}{tulisUkuran(h.antre.sisa)} antre sebagai #{h.antre.id} di {tulisHarga(h.antre.harga)}.{' '}
          {h.antre.diDepan ? `Di depannya ada ${tulisUkuran(h.antre.diDepan)} HYPE.` : 'Posisinya paling depan.'}
        </p>
      )}
      {h.dibatalkan > 0 && !h.tolak && <p>Sisa {tulisUkuran(h.dibatalkan)} dibatalkan, karena IOC tidak antre.</p>}
      {fill.length > 0 && !h.antre && !h.dibatalkan && <p>Tidak ada sisa.</p>}
    </>
  );
}
