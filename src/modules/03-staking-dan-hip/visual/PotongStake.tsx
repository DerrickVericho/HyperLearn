import { useId, useState, type CSSProperties } from 'react';
import {
  diTengah, hitung, KASUS, MILIK_TOKEN, POTONGAN, rataRata, ribuan, sama, STAKE, STAKE_OPERATOR, TEBAKAN_BEBAS, terjangkau, TOTAL, urutkan, VALIDATOR,
  type IdKasus, type Setelan,
} from './potong';
import './visual.css';

const IDS = [1, 2, 3, 4] as const;
const desimal = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tulisHari = (h: number | null) => (h === null ? 'belum dikirim' : h === 0 ? 'hari 0, baru dikirim' : `hari ${h}`);

export default function PotongStake() {
  const uid = useId();
  const [id, setId] = useState<IdKasus>(1);
  const [setelan, setSetelan] = useState<Setelan>(KASUS[1].setelan);
  const [tebakan, setTebakan] = useState('');
  const [dihitung, setDihitung] = useState(false);
  const [peringatan, setPeringatan] = useState(false);
  /** Kasus yang jawabannya sudah dilihat. Dua catatan penyederhanaan menunggu ini. */
  const [dilihat, setDilihat] = useState({ antrean: false, patungan: false });

  const asli = sama(setelan, KASUS[id].setelan);
  const t = asli ? KASUS[id] : TEBAKAN_BEBAS;
  const { suara, hariTarik, patungan } = setelan;
  const h = hitung(setelan);
  const tengah = diTengah(suara);
  const jawaban = t.jawaban(h);

  function ganti(baru: Setelan) {
    setSetelan(baru);
    setTebakan('');
    setDihitung(false);
    setPeringatan(false);
  }
  function hitungSuara() {
    if (!tebakan) return setPeringatan(true);
    setDihitung(true);
    setDilihat({ antrean: dilihat.antrean || hariTarik !== null, patungan: dilihat.patungan || patungan });
  }

  // Sebelum dihitung, gambar hanya menunjukkan setelannya: urut abjad, tanpa garis tengah.
  const urutan = urutkan(suara);
  let abjad = 0;
  const letak = VALIDATOR.map((v) => {
    const dari = dihitung ? urutan.find((b) => b.v === v)!.dari : abjad;
    abjad += STAKE[v];
    return { v, dari };
  });
  const kesimpulan = [
    `Garis tengah jatuh di suara ${tengah.v}, jadi potongannya ${h.median}%.`,
    h.median > 0 && (h.terjangkau ? hariTarik !== null && 'Stake di antrean tarik masih bisa dipotong.' : 'Tetapi penarikan Citra sudah selesai, jadi tidak ada stake yang bisa dipotong.'),
    asli && id === 1 && 'Mark price di modul 2 juga memakai median, dengan alasan yang sama: satu suara ekstrem tidak bisa menarik hasilnya sendirian.',
    asli && id === 3 && 'Geser ke hari 7, lalu hitung lagi.',
  ].filter(Boolean).join(' ');

  const pemilik = patungan
    ? [{ nama: 'Citra', kelas: 'ps-citra', awal: STAKE_OPERATOR - MILIK_TOKEN, rugi: h.rugiCitra }, { nama: 'Pemegang token', kelas: 'ps-token', awal: MILIK_TOKEN, rugi: h.rugiToken }]
    : [{ nama: 'Citra', kelas: 'ps-citra', awal: STAKE_OPERATOR, rugi: h.rugiCitra }];

  return (
    <section className="st-akar" aria-label="Simulasi stake operator dipotong">
      <div className="ps-isi">
        <div className="ps-setelan">
          <fieldset>
            <legend>Kasus</legend>
            {IDS.map((x) => <label key={x}><input type="radio" name={`${uid}k`} checked={x === id} onChange={() => { setId(x); ganti(KASUS[x].setelan); }} /> {x}. {KASUS[x].nama}</label>)}
          </fieldset>
          <p className="ps-cerita">{asli ? KASUS[id].cerita : 'Setelannya sudah kamu ubah. "Ulangi" mengembalikan kasus ini.'}</p>
          <div className="ps-suara" role="group" aria-labelledby={`${uid}s`}>
            <b id={`${uid}s`}>Potongan yang dipilih tiap validator</b>
            {VALIDATOR.map((v) => (
              <fieldset key={v}>
                <legend><b>{v}</b> stake {STAKE[v]}</legend>
                {POTONGAN.map((p) => <label key={p}><input type="radio" name={`${uid}${v}`} checked={suara[v] === p} onChange={() => ganti({ ...setelan, suara: { ...suara, [v]: p } })} />{p}%</label>)}
              </fieldset>
            ))}
          </div>
          <label className="ps-hari" htmlFor={`${uid}h`}>Penarikan Citra: <b>{tulisHari(hariTarik)}</b></label>
          <input id={`${uid}h`} type="range" min={-1} max={8} step={1} value={hariTarik ?? -1} aria-valuetext={tulisHari(hariTarik)} onChange={(e) => { const x = Number(e.target.value); ganti({ ...setelan, hariTarik: x < 0 ? null : x }); }} />
          <label className="ps-patungan"><input type="checkbox" checked={patungan} onChange={() => ganti({ ...setelan, patungan: !patungan })} /> Stake patungan: 400.000 dari pemegang token liquid staking</label>
        </div>

        <div className="ps-tengah">
          <fieldset className="st-tebak">
            <legend>Tebak dulu. {t.tanya}</legend>
            {t.pilihan.map((p) => <label key={p}><input type="radio" name={`${uid}t`} checked={p === tebakan} disabled={dihitung} onChange={() => { setTebakan(p); setPeringatan(false); }} /> {p}</label>)}
          </fieldset>
          <div className="ps-tombol">
            <button className="st-utama" aria-disabled={!tebakan || dihitung} aria-describedby={`${uid}p`} onClick={hitungSuara}>Hitung suara</button>
            <button onClick={() => ganti(KASUS[id].setelan)}>Ulangi</button>
            <span id={`${uid}p`} className={peringatan ? 'ps-peringatan' : ''}>
              {dihitung ? <><b>{tebakan === jawaban ? '✓ Tebakanmu tepat.' : `✕ Tebakanmu ${tebakan}.`}</b>{tebakan !== jawaban && ` Hasilnya ${jawaban}.`}</> : tebakan ? 'Siap dihitung.' : 'Pilih tebakanmu dulu.'}
            </span>
          </div>

          <h3>{dihitung ? 'Suara, diurutkan dari yang terkecil' : 'Suara, lebarnya sesuai stake'}</h3>
          <div className={`ps-grafik ${dihitung ? 'ps-selesai' : ''}`} role="img"
            aria-label={`${letak.toSorted((a, b) => a.dari - b.dari).map(({ v }) => `${v} stake ${STAKE[v]} memilih ${suara[v]}%`).join(', ')}.${dihitung ? ` Garis tengah di ${tengah.v}.` : ''}`}>
            {POTONGAN.map((p) => <span key={p} className="ps-garis" style={{ bottom: `${p}%` }}>{p}%</span>)}
            {letak.map(({ v, dari }) => (
              <div key={v} className={`ps-kolom ${dihitung && v === tengah.v ? 'ps-terpilih' : ''}`} style={{ left: `${(dari / TOTAL) * 100}%`, width: `${(STAKE[v] / TOTAL) * 100}%`, '--tinggi': `${suara[v]}%` } as CSSProperties}>
                <i /><em>{suara[v]}%</em><b>{v}<small>{STAKE[v]}</small></b>
              </div>
            ))}
            {dihitung && <><span className="ps-rata" style={{ bottom: `${rataRata(suara)}%` }} /><span className="ps-median"><b>garis tengah, 45 dari 90</b></span></>}
          </div>
          <div className="ps-kesimpulan">
            {dihitung
              ? <><p>{kesimpulan}</p><p className="ps-kecil"><span className="ps-contoh-rata" aria-hidden="true" /> Rata-rata berbobot {desimal(rataRata(suara))}%, bukan yang dipakai.</p></>
              : <p className="ps-kecil">Garis tengah dan hasilnya muncul setelah "Hitung suara".</p>}
          </div>
        </div>

        <div className="ps-stake">
          <h3>Stake operator: {ribuan(STAKE_OPERATOR)} HYPE</h3>
          <p className="ps-kecil">Tempatnya: <b>{hariTarik === null ? 'masih di-stake' : terjangkau(hariTarik) ? 'antrean tarik' : 'spot, penarikan selesai'}</b></p>
          <h4>Sebelum</h4>
          <div className="ps-batang" aria-hidden="true">{pemilik.map((p) => <Potong key={p.nama} kelas={p.kelas} jumlah={p.awal} />)}</div>
          <h4>Sesudah</h4>
          <div className="ps-batang" aria-hidden="true">
            {dihitung ? pemilik.map((p) => [<Potong key={p.nama} kelas={p.kelas} jumlah={p.awal - p.rugi} />, <Potong key={`${p.nama}b`} kelas="ps-bakar" jumlah={p.rugi} />]) : <span className="ps-tunggu">?</span>}
          </div>
          <ul>
            {pemilik.map((p) => <li key={p.nama}><i className={p.kelas} />{p.nama}<b>{dihitung ? <>{ribuan(p.awal)} → {ribuan(p.awal - p.rugi)}</> : ribuan(p.awal)}</b></li>)}
            <li><i className="ps-bakar" />Dibakar<b>{dihitung ? ribuan(h.dibakar) : '?'}</b></li>
            <li><i />Diterima trader<b>{dihitung ? 0 : '?'}</b></li>
            {patungan && <li><i />Rasio tukar token<b>{dihitung ? `1,00 → ${desimal(h.rasio)}` : '1,00'}</b></li>}
          </ul>
        </div>
      </div>
      <p className="st-sr" aria-live="polite">
        {dihitung && `${tebakan === jawaban ? 'Tebakanmu tepat.' : `Tebakanmu ${tebakan}, hasilnya ${jawaban}.`} ${kesimpulan} Dibakar ${ribuan(h.dibakar)} HYPE. Diterima trader 0.${patungan ? ` Citra rugi ${ribuan(h.rugiCitra)}, pemegang token rugi ${ribuan(h.rugiToken)}. Rasio tukar ${desimal(h.rasio)}.` : ''}`}
        {peringatan && 'Pilih tebakanmu dulu.'}
      </p>

      <aside className="st-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Semua validator memilih, dan 0% berarti menolak. Docs tidak merinci abstain, hasil seri, atau lama pemungutan suara.</li>
          <li>Pilihan 0, 20, 50, dan 100 mengikuti pedoman di docs. Pedoman itu batas atas, bukan tarif.</li>
          {/* Dua catatan ini menjawab tebakan kasus 3 dan 4. */}
          <li>{dilihat.antrean
            ? 'Pemotongan dianggap terjadi saat suara dihitung. Setelah penarikan selesai, stake dianggap tidak terjangkau. Docs hanya menyebut stake masih bisa dipotong selama antrean tarik.'
            : 'Satu catatan terbuka setelah kasus 3 dihitung.'}</li>
          <li>{dilihat.patungan
            ? 'Kerugian dibagi rata menurut porsi. Pembagian aslinya bergantung pada kontrak liquid staking-nya.'
            : 'Satu catatan terbuka setelah kasus 4 dihitung.'}</li>
        </ul>
      </aside>
    </section>
  );
}

const Potong = ({ kelas, jumlah }: { kelas: string; jumlah: number }) => <span className={kelas} style={{ width: `${(jumlah / STAKE_OPERATOR) * 100}%` }} />;
