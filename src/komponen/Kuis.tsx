import { useId, useRef, useState } from 'react';
import './belajar.css';

export interface Soal {
  tanya: string;
  pilihan: { teks: string; benar?: boolean; alasan: string }[];
}

/** Pilihan ganda. Alasan muncul setelah menjawab, dan pelajar boleh mencoba pilihan lain.
    Tombol panah hanya berpindah pilihan. Jawabannya baru diperiksa lewat klik, Spasi, atau Enter. */
export default function Kuis({ soal }: { soal: Soal[] }) {
  return (
    <div className="kuis">
      {soal.map((s) => (
        <SatuSoal key={s.tanya} {...s} />
      ))}
    </div>
  );
}

function SatuSoal({ tanya, pilihan }: Soal) {
  const nama = useId();
  const [dipilih, setDipilih] = useState<number>();
  const [diperiksa, setDiperiksa] = useState(false);
  const panah = useRef(false); // browser mengirim change dan click juga untuk tombol panah
  const p = dipilih === undefined || !diperiksa ? undefined : pilihan[dipilih];
  return (
    <fieldset
      onKeyDown={(e) => {
        panah.current = e.key.startsWith('Arrow');
        if (e.key === ' ' || e.key === 'Enter') setDiperiksa(true);
      }}
      onKeyUp={() => { panah.current = false; }}
    >
      <legend>{tanya}</legend>
      {pilihan.map((x, i) => (
        <label key={x.teks}>
          <input type="radio" name={nama} checked={dipilih === i} onChange={() => { setDipilih(i); setDiperiksa(!panah.current); }} onClick={() => { if (!panah.current) setDiperiksa(true); }} />
          <span>{x.teks}</span>
        </label>
      ))}
      <p role="status" className={p?.benar ? 'benar' : 'salah'}>
        {dipilih !== undefined && !diperiksa && <span className="netral">Tekan Enter untuk memeriksa pilihan ini.</span>}
        {p && (
          <>
            <strong>{p.benar ? 'Benar.' : 'Belum tepat.'}</strong> {p.alasan}
          </>
        )}
      </p>
    </fieldset>
  );
}
