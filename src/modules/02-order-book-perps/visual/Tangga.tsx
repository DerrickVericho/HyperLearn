import type { CSSProperties } from 'react';
import { jumlah, level, tulisHarga, tulisUkuran, type Langkah, type Level, type Order, type Sisi } from './book';

const BATAS = 8; // level per sisi yang ditampilkan

interface Props {
  order: Order[];
  /** Order sebelum aksi terakhir, untuk menulis "tadi 3". */
  tadi?: Order[];
  /** Ukuran yang dianggap selebar penuh. */
  skala: number;
  /** Order antre yang sedang match. */
  langkah?: Langkah;
  /** Order masuk yang sedang dicocokkan. */
  masuk?: { teks: string; sisa: number; diminta: number };
  /** Order yang baru antre. */
  baru?: number;
  ringkas?: boolean;
}

export const skalaBook = (order: Order[]) =>
  Math.max(1, ...(['beli', 'jual'] as const).flatMap((s) => level(order, s).map((l) => jumlah(l.order))));

/** Order book sebagai tangga harga: ask di atas, bid di bawah, harga terbaik bertemu di tengah. */
export default function Tangga({ order, tadi, skala, langkah, masuk, baru, ringkas }: Props) {
  const desimal = Math.max(2, ...order.map((o) => (tulisHarga(o.harga).split('.')[1] ?? '').length));
  const [bid, ask] = [level(order, 'beli'), level(order, 'jual')];
  const terbaik = (l: Level[]) => l.find((x) => jumlah(x.order) > 0)?.harga;
  const [b, a] = [terbaik(bid), terbaik(ask)];

  const sisi = (s: Sisi, semua: Level[], best?: number) => {
    // Kalau levelnya banyak, buang yang sudah habis supaya level yang sedang match tetap kelihatan.
    const ada = semua.length > BATAS ? semua.filter((l) => jumlah(l.order) > 0 || l.harga === langkah?.harga) : semua;
    const tampil = ada.filter((l, i) => i < BATAS || l.order.some((o) => o.pemilik === 'Kamu'));
    const lain = ada.length - tampil.length;
    const catatan = lain > 0 && <p className="ob-lain">{lain} level lain yang lebih jauh tidak ditampilkan</p>;
    return (
      <div className={`ob-sisi ob-${s}`}>
        {s === 'jual' && catatan}
        {tampil.length === 0 && <p className="ob-lain">Tidak ada order {s}</p>}
        <ol className="ob-level" aria-label={s === 'jual' ? 'Order jual, harga terendah paling bawah' : 'Order beli, harga tertinggi paling atas'}>
          {(s === 'jual' ? [...tampil].reverse() : tampil).map((l) => (
            <li key={l.harga} className={l.harga === best ? 'ob-terbaik' : undefined}>
              <span className="ob-harga">
                {tulisHarga(l.harga, desimal)}
                {l.harga === best && <small>{s === 'jual' ? 'best ask' : 'best bid'}</small>}
              </span>
              <ol className="ob-antre">
                {l.order.map((o) => (
                  <Segmen key={o.id} o={o} skala={skala} tadi={tadi?.find((x) => x.id === o.id)?.sisa} langkah={langkah?.id === o.id ? langkah : undefined} baru={o.id === baru} />
                ))}
              </ol>
              <span className="ob-total">{tulisUkuran(jumlah(l.order))}</span>
            </li>
          ))}
        </ol>
        {s === 'beli' && catatan}
      </div>
    );
  };

  return (
    <div className={`ob-tangga${ringkas ? ' ob-ringkas' : ''}`}>
      <div className="ob-kepala"><span>Harga</span><span>Antrean, paling depan di kiri</span><span>Total</span></div>
      {sisi('jual', ask, a)}
      <div className="ob-tengah">
        {masuk ? (
          <>
            <span className="ob-harga">Masuk</span>
            <span className="ob-antre">
              <span className="ob-segmen">
                <i className="ob-batang" style={{ '--p': Math.min(1, masuk.sisa / skala) } as CSSProperties} />
                <span className="ob-nama">{masuk.teks}, sisa <b>{tulisUkuran(masuk.sisa)}</b> dari {tulisUkuran(masuk.diminta)}</span>
              </span>
            </span>
          </>
        ) : <span className="ob-spread">{a !== undefined && b !== undefined ? `Spread ${tulisHarga(a - b)}` : 'Satu sisi book kosong'}</span>}
      </div>
      {sisi('beli', bid, b)}
    </div>
  );
}

function Segmen({ o, skala, tadi, langkah, baru }: { o: Order; skala: number; tadi?: number; langkah?: Langkah; baru: boolean }) {
  const kelas = ['ob-segmen', o.pemilik === 'Kamu' && 'ob-kamu', langkah && 'ob-match', baru && 'ob-baru'].filter(Boolean).join(' ');
  return (
    <li className={kelas}>
      <i className="ob-batang" style={{ '--p': o.sisa / skala } as CSSProperties} />
      <span className="ob-nama">
        {o.pemilik === 'Pasar' ? (o.n ? `${o.n} order` : 'Pasar') : <><b>{o.pemilik}</b> {o.sisa ? tulisUkuran(o.sisa) : langkah?.jenis === 'batal-sendiri' ? '' : 'habis'} <small>#{o.id}</small></>}
        {langkah ? <mark>{langkah.jenis === 'fill' ? `terisi ${tulisUkuran(langkah.ukuran)}` : 'dibatalkan'}</mark>
          : tadi !== undefined && tadi !== o.sisa && <mark>tadi {tulisUkuran(tadi)}</mark>}
      </span>
    </li>
  );
}
