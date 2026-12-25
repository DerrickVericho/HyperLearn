import { useId, type ReactNode } from 'react';
import type { Sisi, Tipe } from './book';

/** Pilihan radio dalam satu baris. Radio asli, jadi tombol panah langsung bekerja. */
export function Pilihan<T extends string | number>({ label, nilai, opsi, ganti }: {
  label: string; nilai: T; opsi: readonly (readonly [T, string])[]; ganti: (v: T) => void;
}) {
  const nama = useId();
  return (
    <fieldset className="ob-pilihan">
      <legend>{label}</legend>
      {opsi.map(([v, teks]) => (
        <label key={v}>
          <input type="radio" name={nama} checked={v === nilai} onChange={() => ganti(v)} /> {teks}
        </label>
      ))}
    </fieldset>
  );
}

export function Isian({ label, satuan, nilai, ganti }: { label: string; satuan: string; nilai: string; ganti: (v: string) => void }) {
  return (
    <label className="ob-isian">
      <span>{label} <small>{satuan}</small></span>
      <input value={nilai} onChange={(e) => ganti(e.target.value)} inputMode="decimal" autoComplete="off" />
    </label>
  );
}

export interface IsianOrder { pemilik: string; sisi: Sisi; tipe: Tipe; harga: string; ukuran: string }
export function FormOrder({ isian, ganti }: { isian: IsianOrder; ganti: (i: IsianOrder) => void }) {
  const set = <K extends keyof IsianOrder>(k: K) => (v: IsianOrder[K]) => ganti({ ...isian, [k]: v });
  return (
    <>
      <Pilihan label="Pengirim" nilai={isian.pemilik} opsi={[['Kamu', 'Kamu'], ['Tara', 'Tara']]} ganti={set('pemilik')} />
      <Pilihan label="Sisi" nilai={isian.sisi} opsi={[['beli', 'Beli'], ['jual', 'Jual']]} ganti={set('sisi')} />
      <Pilihan label="Tipe" nilai={isian.tipe} opsi={[['GTC', 'GTC'], ['IOC', 'IOC'], ['ALO', 'ALO']]} ganti={set('tipe')} />
      <div className="ob-angka">
        <Isian label="Ukuran" satuan="HYPE" nilai={isian.ukuran} ganti={set('ukuran')} />
        <Isian label="Harga" satuan="USDC" nilai={isian.harga} ganti={set('harga')} />
      </div>
    </>
  );
}

export function Penyederhanaan({ children }: { children: ReactNode }) {
  return (
    <aside className="ob-sederhana">
      <h3>Yang disederhanakan</h3>
      <ul>{children}</ul>
    </aside>
  );
}

export const kurangiGerak = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
