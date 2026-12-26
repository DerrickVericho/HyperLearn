import { useEffect, useState } from 'react';

/** Langkah 0 sampai `akhir`, maju satu per satu atau berputar sendiri. Saat reduced motion, putar() langsung ke akhir. */
export function usePutar(akhir: number, jeda: number) {
  const [langkah, setLangkah] = useState(0);
  const [putar, setPutar] = useState(false);
  const berputar = putar && langkah < akhir;

  useEffect(() => {
    if (!berputar) return;
    const t = setTimeout(() => setLangkah(langkah + 1), jeda);
    return () => clearTimeout(t);
  }, [berputar, langkah, jeda]);

  return {
    langkah,
    berputar,
    ke(n: number) { setPutar(false); setLangkah(n); },
    putar() {
      if (berputar) return setPutar(false);
      const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
      setPutar(!diam);
      setLangkah(diam ? akhir : langkah + 1);
    },
  };
}
