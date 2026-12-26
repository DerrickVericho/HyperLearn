import { useId, useState } from 'react';

interface Props {
  tanya: string;
  pilihan: { teks: string; kabar: string }[];
  /** Indeks tebakan yang sudah dikunci. */
  terkunci: number | undefined;
  onKunci: (i: number) => void;
}

export default function Tebak({ tanya, pilihan, terkunci, onKunci }: Props) {
  const uid = useId();
  const [pilih, setPilih] = useState<number>();
  const tersimpan = terkunci ?? pilih;
  return (
    <>
      <fieldset className="v13-tebak">
        <legend>{tanya}</legend>
        {pilihan.map((p, i) => (
          <label key={p.teks}>
            <input type="radio" name={uid} checked={tersimpan === i} disabled={terkunci !== undefined} onChange={() => setPilih(i)} /> {p.teks}
          </label>
        ))}
        {/* Tombolnya tetap ada sesudah dikunci, supaya fokus keyboard tidak hilang. */}
        <button type="button" aria-disabled={terkunci !== undefined || pilih === undefined}
          onClick={() => { if (terkunci === undefined && pilih !== undefined) onKunci(pilih); }}>
          {terkunci === undefined ? 'Kunci tebakan' : 'Tebakan terkunci'}
        </button>
      </fieldset>
      <div role="status" className="v13-kabar">{terkunci !== undefined && <p>{pilihan[terkunci].kabar}</p>}</div>
    </>
  );
}
