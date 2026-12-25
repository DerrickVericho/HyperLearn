import { useId, useState } from 'react';
import './belajar.css';

export interface Soal {
  tanya: string;
  pilihan: { teks: string; benar?: boolean; alasan: string }[];
}

/** Pilihan ganda. Alasan muncul setelah menjawab, dan pelajar boleh mencoba pilihan lain. */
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
  const p = dipilih === undefined ? undefined : pilihan[dipilih];
  return (
    <fieldset>
      <legend>{tanya}</legend>
      {pilihan.map((x, i) => (
        <label key={x.teks}>
          <input type="radio" name={nama} checked={dipilih === i} onChange={() => setDipilih(i)} />
          <span>{x.teks}</span>
        </label>
      ))}
      <p role="status" className={p?.benar ? 'benar' : 'salah'}>
        {p && (
          <>
            <strong>{p.benar ? 'Benar.' : 'Belum tepat.'}</strong> {p.alasan}
          </>
        )}
      </p>
    </fieldset>
  );
}
