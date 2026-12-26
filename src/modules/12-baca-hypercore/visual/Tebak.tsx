import { useId, useState } from 'react';

interface Props {
  tanya: string;
  pilihan: string[];
  /** Indeks tebakan yang sudah dikunci. */
  terkunci: number | undefined;
  onKunci: (i: number) => void;
}

export default function Tebak({ tanya, pilihan, terkunci, onKunci }: Props) {
  const uid = useId();
  const [pilih, setPilih] = useState<number>();
  const tersimpan = terkunci ?? pilih;
  return (
    <fieldset className="v12-tebak">
      <legend>{tanya}</legend>
      {pilihan.map((teks, i) => (
        <label key={teks}>
          <input type="radio" name={uid} checked={tersimpan === i} disabled={terkunci !== undefined} onChange={() => setPilih(i)} /> {teks}
        </label>
      ))}
      {/* Tombolnya tetap ada sesudah dikunci, supaya fokus keyboard tidak hilang. */}
      <button type="button" aria-disabled={terkunci !== undefined || pilih === undefined}
        onClick={() => { if (terkunci === undefined && pilih !== undefined) onKunci(pilih); }}>
        {terkunci === undefined ? 'Kunci tebakan' : 'Tebakan terkunci'}
      </button>
    </fieldset>
  );
}
