import { useId, useState } from 'react';
import { angka } from './angka';
import { HARGA_LIKUIDASI, HARGA_MACET, likuidasi, POSISI } from './pinjaman';
import Tebak from './Tebak';
import './visual.css';

const MULAI = ['Di bawah 32', 'Di bawah 24', 'Di bawah 30'];
const PENANGGUNG = ['Peminjam', 'Likuidator', 'Penyetor'];
const BENAR_A = 0;
const BENAR_B = 2;
const CEPAT = [40, 36, 33, 32, 31, 28, 26, 25.92, 25, 24, 22, 20];
const SKALA = 4500; // nilai USDC selebar batang penuh
const lebar = (x: number) => `${(x / SKALA) * 100}%`;

/** `awalA` hanya untuk tes: keadaan sesudah tebakan pertama. */
export default function PosisiPinjaman({ awalA }: { awalA?: number }) {
  const uid = useId();
  const [harga, setHarga] = useState(40);
  const [a, setA] = useState(awalA);
  const [b, setB] = useState<number>();
  const buka = a !== undefined && b !== undefined;
  const l = likuidasi(harga);
  const bisa = buka && l.bisa;
  const likuidator = bisa ? l.diambil * harga : 0;
  const peminjam = bisa ? l.kembaliNilai : l.nilai;

  return (
    <section className="v10-akar" aria-label="Posisi pinjaman">
      <p>Peminjam menaruh jaminan {angka(POSISI.jaminan)} HYPE dan berutang {angka(POSISI.utang)} USDC. Uang yang dipinjam berasal dari penyetor. Batas likuidasi {angka(POSISI.batas * 100)}%, bonus likuidator {angka(POSISI.bonus * 100)}%. Likuidasi tidak otomatis: harus ada yang memanggilnya.</p>

      <Tebak tanya="Tebak dulu (1). Di harga berapa posisi ini mulai bisa dilikuidasi?" pilihan={MULAI} terkunci={a} onKunci={setA} />
      {a !== undefined && (
        <Tebak tanya="Tebak dulu (2). Di harga 24 ada kekurangan. Siapa yang menanggungnya?" pilihan={PENANGGUNG} terkunci={b}
          onKunci={(i) => { setB(i); setHarga(24); }} />
      )}
      <div className="v10-kabar" role="status">
        {buka && (
          <>
            <p><b>Tebakan 1: {a === BENAR_A ? 'tepat.' : 'meleset.'}</b> Posisi bisa dilikuidasi begitu harga di bawah {angka(HARGA_LIKUIDASI)}.</p>
            <p><b>Tebakan 2: {b === BENAR_B ? 'tepat.' : 'meleset.'}</b> Penyetor yang menanggung: utang {angka(likuidasi(24).macet, 4)} USDC tidak tertutup jaminan. Itu utang macet, yang mulai muncul di bawah harga {angka(HARGA_MACET)}.</p>
          </>
        )}
      </div>

      <div className="v10-atur">
        <label htmlFor={`${uid}h`}>Harga HYPE: <b>{angka(harga)} USDC</b></label>
        <input id={`${uid}h`} type="range" min={20} max={45} step={0.5} value={harga} disabled={!buka}
          aria-valuetext={`${angka(harga)} USDC`} onChange={(e) => setHarga(Number(e.target.value))} />
        {buka ? (
          <div className="v10-cepat" role="group" aria-label="Pilihan cepat harga HYPE">
            {CEPAT.map((n) => <button key={n} type="button" aria-pressed={harga === n} onClick={() => setHarga(n)}>{angka(n)}</button>)}
          </div>
        ) : <small>Penggeser terbuka sesudah kedua tebakan.</small>}
      </div>

      <h3>Jaminan senilai {angka(l.nilai)} USDC</h3>
      {buka && (
        <p className="v10-status">
          Health factor <b>{angka(l.hf, 5)}</b>. {l.bisa ? 'Bisa dilikuidasi. Batang di bawah menunjukkan hasilnya kalau ada yang memanggil likuidasi di harga ini.' : 'Sehat: belum bisa dilikuidasi.'}
        </p>
      )}
      <div className="v10-jaminan" aria-hidden="true">
        <i className="v10-likuidator" style={{ width: lebar(likuidator) }} />
        <i className="v10-peminjam" style={{ width: lebar(peminjam) }} />
        <i className="v10-macet" style={{ width: lebar(bisa ? l.macet : 0) }} />
        {buka && <u style={{ left: lebar(POSISI.utang / POSISI.batas) }} />}
      </div>
      <ul className="v10-legenda">
        {bisa && <li><i className="v10-kotak v10-likuidator" /> Milik likuidator: {angka(likuidator)} USDC</li>}
        <li><i className="v10-kotak v10-peminjam" /> {bisa ? 'Kembali ke peminjam' : 'Jaminan milik peminjam'}: {angka(peminjam)} USDC</li>
        {bisa && <li><i className="v10-kotak v10-macet" /> Utang tidak tertutup (di luar jaminan): {angka(l.macet, 4)} USDC</li>}
        {buka && <li><i className="v10-garis v10-g-batas" /> Garis putus: batas likuidasi, jaminan {angka(POSISI.utang / POSISI.batas)} USDC (harga {angka(HARGA_LIKUIDASI)})</li>}
      </ul>

      {buka && (
        <dl className="v10-angka">
          <div><dt>Utang dibayar likuidator</dt><dd>{l.bisa ? `${angka(l.dibayar, 4)} USDC` : 'belum ada'}</dd></div>
          <div><dt>HYPE diambil likuidator</dt><dd>{angka(l.diambil, 4)}</dd></div>
          <div><dt>HYPE kembali ke peminjam</dt><dd>{l.bisa ? angka(l.kembali, 4) : 'tidak ada likuidasi'}</dd></div>
          <div><dt>Untung likuidator</dt><dd>{angka(l.untung)} USDC</dd></div>
          <div><dt>Utang macet (ditanggung penyetor)</dt><dd>{angka(l.macet, 4)} USDC</dd></div>
        </dl>
      )}

      <aside className="v10-sederhana">
        <h3>Yang disederhanakan</h3>
        <p>Likuidasi penuh dalam satu kali (Aave membatasi 50% dalam banyak kasus), tanpa bunga, gas, dan biaya menjual jaminan. Batas pinjam dianggap sama dengan batas likuidasi. Penggeser menunjukkan likuidasi di harga itu, bukan perjalanan harga.</p>
      </aside>
    </section>
  );
}
