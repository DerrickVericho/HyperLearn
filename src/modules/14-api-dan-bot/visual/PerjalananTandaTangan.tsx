import { useEffect, useId, useState, type ReactNode } from 'react';
import Tebak from '../../13-tulis-ke-hypercore/visual/Tebak';
import { AKUN, barisBeda, bedaLangkah, SALAH, susun, tandaDanPulihkan, type Salah, type Sisi } from './tandatangan';
import './visual.css';

const PILIHAN = [
  { teks: 'Tanda tangannya tidak sah, jadi pesanan ditolak', kabar: 'Belum tepat. Tanda tangannya sah untuk hash milikmu, dan server tidak tahu hash itu. Ia memulihkan alamat dari hash hitungannya sendiri, mendapat alamat lain, lalu menjawab bahwa alamat itu tidak terdaftar.' },
  { teks: 'Alamat yang tidak kamu kenal tidak terdaftar', kabar: 'Tepat. Server memulihkan alamat dari hash hitungannya sendiri. Hash-nya lain, jadi alamatnya lain.' },
  { teks: 'Pesanan diterima, karena isinya sama', kabar: 'Belum tepat. Isinya sama bagi mata, tetapi urutan byte-nya lain, jadi hash-nya lain. Alamat yang dipulihkan server bukan alamatmu, dan alamat itu tidak terdaftar.' },
];

type Tanda = Awaited<ReturnType<typeof tandaDanPulihkan>> & { salah: Salah | undefined };

interface Keadaan {
  salah?: Salah;
  tebakan?: number;
  sorot?: string;
  /** Hasil async. Bisa tertinggal dari `salah`, jadi dicocokkan sebelum dipakai. */
  tanda?: Tanda;
}

export default function PerjalananTandaTangan() {
  const [k, setK] = useState<Keadaan>({});
  const ubah = (baru: Partial<Keadaan>) => setK((lama) => ({ ...lama, ...baru }));
  useEffect(() => {
    let batal = false;
    tandaDanPulihkan(k.salah).then((t) => { if (!batal) ubah({ tanda: { ...t, salah: k.salah } }); });
    return () => { batal = true; };
  }, [k.salah]);
  return <Tampilan {...k} ubah={ubah} />;
}

/** Tampilan tanpa state sendiri, supaya tes bisa memeriksa tiap keadaan. */
export function Tampilan({ salah, tebakan, sorot, tanda, ubah }: Keadaan & { ubah: (k: Partial<Keadaan>) => void }) {
  const uid = useId();
  const data = susun(salah);
  const { klien, server } = data;
  const beda = bedaLangkah(data);
  const pertama = beda.indexOf(true);
  const t = tanda && tanda.salah === salah ? tanda : undefined;
  const sama = t?.alamat === AKUN.address;
  const terkunci = tebakan === undefined;

  const json = (s: Sisi, lain: Sisi) => {
    const tandai = barisBeda(s.baris, lain.baris);
    return (
      <>
        <ul className="v14-kode">
          {s.baris.map((b) => (
            <li key={b.id}>
              <button type="button" aria-pressed={sorot === b.id} onClick={() => ubah({ sorot: sorot === b.id ? undefined : b.id })}>
                {b.teks}
                {tandai.has(b.id) && <span className="v14-tanda"> ≠ beda</span>}
              </button>
            </li>
          ))}
        </ul>
        <p className="v14-hex">di luar aksi: "nonce": {s.nonceBadan}{s.vaultBadan && <>, "vaultAddress": "{s.vaultBadan}"</>}</p>
      </>
    );
  };
  const byte = (s: Sisi, lain: Sisi) => {
    const tandai = barisBeda(s.baris, lain.baris);
    return (
      <>
        <p className="v14-hex">
          {s.baris.map((b) => {
            const isi = <span className={tandai.has(b.id) ? 'v14-beda' : undefined}>{b.hex}</span>;
            return <span key={b.id}>{sorot === b.id ? <mark>{isi}</mark> : isi} </span>;
          })}
        </p>
        <p><small>{s.baris.reduce((n, b) => n + b.hex.length / 2, 0)} byte{tandai.size > 0 && '. Garis putus-putus: berbeda'}</small></p>
      </>
    );
  };
  const hash = (s: Sisi) => (
    <>
      <p><small>keccak256 dari byte di atas + nonce {s.nonceHash} + {s.vaultHash ? <>01 + alamat vault</> : <>00 (tanpa vault)</>}</small></p>
      <p className="v14-hex">{s.hash}</p>
    </>
  );
  const agen = (s: Sisi) => (
    <dl>
      <dt>source</dt><dd>"{s.source}"</dd>
      <dt>connectionId</dt><dd className="v14-hex">{s.hash}</dd>
      <dt>chainId di domain</dt><dd>{s.chainId}</dd>
    </dl>
  );

  const langkah = (no: number, judul: string, isi: (s: Sisi, lain: Sisi) => ReactNode) => (
    <div className={`v14-langkah${no - 1 === pertama ? ' v14-awal-beda' : ''}`}>
      <h4>
        {no}. {judul}: {beda[no - 1] ? 'berbeda' : 'sama'}
        {no - 1 === pertama && <strong> (mulai berbeda di sini)</strong>}
      </h4>
      <div className="v14-lajur"><p className="v14-siapa">Komputermu</p>{isi(klien, server)}</div>
      <div className="v14-lajur"><p className="v14-siapa">Server</p>{isi(server, klien)}</div>
    </div>
  );

  return (
    <section className="v14-akar" aria-label="Perjalanan satu tanda tangan">
      <p>Pesanan acuan dari SDK: beli aset 4, harga 1670.1, ukuran 0.0147, IOC, mainnet. Ditandatangani dengan kunci uji publik. Siapa pun tahu kunci itu, jadi jangan pernah mengirim dana ke alamatnya.</p>
      <p>Alamatmu: <code>{AKUN.address}</code></p>

      <Tebak tanya="Klienmu menulis s sebelum p di aksi. Kuncinya benar. Apa jawaban server?" pilihan={PILIHAN} terkunci={tebakan}
        onKunci={(i) => ubah({ tebakan: i, salah: 'urutan' })} />

      <fieldset>
        <legend>Kesalahan klien</legend>
        {[{ id: undefined, label: 'Tidak ada' }, ...SALAH].map((s) => (
          <label key={s.label}>
            <input type="radio" name={`${uid}salah`} checked={salah === s.id} disabled={terkunci && s.id !== undefined} onChange={() => ubah({ salah: s.id })} /> {s.label}
          </label>
        ))}
      </fieldset>
      {terkunci && <p><small>Kesalahan bisa dipilih sesudah tebakan dikunci.</small></p>}

      <p><small>Tekan satu baris JSON untuk menyorot byte-nya.</small></p>
      {langkah(1, 'JSON aksi', json)}
      {langkah(2, 'Byte msgpack', byte)}
      {langkah(3, 'Hash (connectionId)', hash)}
      {langkah(4, 'Agent yang ditandatangani', agen)}
      <div className="v14-langkah">
        <h4>5. Hasil</h4>
        <div className="v14-lajur">
          <p className="v14-siapa">Komputermu: tanda tangan</p>
          {t ? <dl><dt>r</dt><dd className="v14-hex">{t.r}</dd><dt>s</dt><dd className="v14-hex">{t.s}</dd><dt>v</dt><dd>{t.v}</dd></dl> : <p>Menghitung...</p>}
        </div>
        <div className="v14-lajur">
          <p className="v14-siapa">Server: alamat yang dipulihkan</p>
          {t ? <p className="v14-hex">{t.alamat}</p> : <p>Menghitung...</p>}
        </div>
      </div>

      <div role="status" className={`v14-jawab${t && !sama ? ' v14-tolak' : ''}`}>
        {!t ? <p>Menghitung...</p> : (
          <>
            <p><strong>{sama ? 'Jawaban server (model): diterima' : 'Jawaban server (model): ditolak'}</strong></p>
            {sama
              ? <p>Alamat yang dipulihkan sama dengan alamatmu.</p>
              : <><p className="v14-hex">L1 error: User or API Wallet {t.alamat} does not exist.</p><p>Alamat itu bukan alamatmu.{pertama >= 0 && ` Kedua lajur mulai berbeda di langkah ${pertama + 1}.`}</p></>}
          </>
        )}
      </div>

      <aside className="v14-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Tidak ada yang dikirim. Lajur server adalah model di browser ini.</li>
          <li>Model server menghitung hash dari JSON yang sudah dirapikan. Cara server asli merapikannya tidak didokumentasikan.</li>
          <li>Server asli juga memeriksa saldo, nonce, dan aturan pesanan. Untuk alamat asing, jawabannya bisa juga berbunyi "Must deposit before performing actions".</li>
          <li>Aset 4 adalah ETH di testnet, bukan di mainnet. Angkanya diambil apa adanya dari contoh SDK.</li>
          <li>Baris JSON disingkat: kurung penutup tidak ditulis.</li>
        </ul>
      </aside>
    </section>
  );
}
