import { useEffect, useState } from 'react';

/** Penanda modul selesai. Dibaca lagi oleh halaman depan. */
export default function Selesai({ id }: { id: string }) {
  const kunci = `hyperlearn:selesai:${id}`;
  const [selesai, setSelesai] = useState(false);
  useEffect(() => setSelesai(localStorage.getItem(kunci) === '1'), [kunci]);
  return (
    <label className="selesai">
      <input
        type="checkbox"
        checked={selesai}
        onChange={(e) => {
          setSelesai(e.target.checked);
          if (e.target.checked) localStorage.setItem(kunci, '1');
          else localStorage.removeItem(kunci);
        }}
      />{' '}
      Saya sudah paham modul ini
    </label>
  );
}
