import { BUKTI, type Profil } from './peta';

export const KUNCI = 'hyperlearn:17-masuk-industri:peta-bukti';
export const KOSONG: Profil = { punya: [], software: 0, web3: 0, gelar: false };

/** Isian tahun: bilangan bulat 0 sampai 40. Yang bukan angka menjadi 0. */
export const tahun = (n: unknown) => (typeof n === 'number' && n > 0 ? Math.min(40, Math.floor(n)) : 0);

/** Baca isi localStorage. Data rusak dianggap kosong. */
export function baca(teks: string | null): Profil {
  try {
    const d = JSON.parse(teks!);
    if (!Array.isArray(d.punya)) return KOSONG;
    return {
      punya: BUKTI.map((b) => b.id).filter((id) => d.punya.includes(id)),
      software: tahun(d.software),
      web3: tahun(d.web3),
      gelar: d.gelar === true,
    };
  } catch {
    return KOSONG;
  }
}
