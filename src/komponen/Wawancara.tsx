import { useEffect, useId, useRef, useState } from 'react';
import './belajar.css';

interface Props {
  /** Pengenal unik, misalnya "02-order-book-perps:1". */
  id: string;
  tanya: string;
  /** Poin yang sebaiknya ada dalam jawaban. */
  poin: string[];
}

const MINIMAL = 80;

/** Pertanyaan gaya wawancara. Poin jawaban baru bisa dibuka setelah pelajar menulis jawabannya sendiri. */
export default function Wawancara({ id, tanya, poin }: Props) {
  const kunci = `hyperlearn:jawaban:${id}`;
  const area = useId();
  const [jawaban, setJawaban] = useState('');
  const [terbuka, setTerbuka] = useState(false);
  useEffect(() => setJawaban(localStorage.getItem(kunci) ?? ''), [kunci]);
  const poinRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (terbuka) poinRef.current?.focus(); }, [terbuka]);
  const kurang = MINIMAL - jawaban.trim().length;

  return (
    <section className="wawancara">
      <label htmlFor={area}>{tanya}</label>
      <textarea
        id={area}
        rows={5}
        value={jawaban}
        onChange={(e) => {
          setJawaban(e.target.value);
          localStorage.setItem(kunci, e.target.value);
        }}
      />
      {terbuka ? (
        <>
          <p ref={poinRef} tabIndex={-1}>Bandingkan jawabanmu dengan poin ini:</p>
          <ul>{poin.map((p) => <li key={p}>{p}</li>)}</ul>
        </>
      ) : (
        <button onClick={() => setTerbuka(true)} disabled={kurang > 0}>
          {kurang > 0 ? `Tulis ${kurang} huruf lagi untuk membandingkan` : 'Bandingkan jawaban'}
        </button>
      )}
    </section>
  );
}
