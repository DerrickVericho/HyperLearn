import { useId, useState } from 'react';
import { baca, KOSONG, KUNCI, tahun } from './isian';
import { BUKTI, buktiUntuk, hitung, langkahBerikutnya, LOWONGAN, status, type Profil, type Status, type Syarat } from './peta';
import './PetaBukti.css';

const TANDA_STATUS: Record<Status, { ikon: string; kata: string }> = {
  ada: { ikon: '✓', kata: 'Ada bukti' },
  'bisa-dibuat': { ikon: '+', kata: 'Bisa dibuat' },
  'di-luar': { ikon: '×', kata: 'Di luar portofolio' },
};
const SEMUA = BUKTI.map((b) => b.id);

function keterangan(s: Syarat, p: Profil, st: Status): string {
  if ('tahun' in s) return `Diminta ${s.tahun} tahun, kamu ${p[s.bidang]}.`;
  if ('gelar' in s) return st === 'ada' ? 'Kamu mencentang gelar.' : 'Kamu tidak mencentang gelar.';
  if ('luar' in s) return `${s.luar}.`;
  // Kalau belum ada bukti, sebut semua bukti yang bisa menutupnya.
  const daftar = buktiUntuk(s, st === 'ada' ? p : { ...p, punya: SEMUA }).map((b) => b.nama).join('; ');
  return st === 'ada' ? `${daftar}.` : `Ditutup oleh salah satu: ${daftar}.`;
}

// Penyimpanan bisa diblokir browser. Visualnya tetap jalan tanpa itu.
function muat(): Profil {
  try { return baca(localStorage.getItem(KUNCI)); } catch { return KOSONG; }
}
function simpan(p: Profil | null) {
  try {
    if (p) localStorage.setItem(KUNCI, JSON.stringify(p));
    else localStorage.removeItem(KUNCI);
  } catch { /* isian hanya bertahan sampai halaman ditutup */ }
}

export function PetaBukti() {
  const uid = useId();
  const [p, setP] = useState<Profil>(muat);
  const [dipilih, setDipilih] = useState(LOWONGAN[0].id);
  const ubah = (baru: Partial<Profil>) => {
    const q = { ...p, ...baru };
    setP(q);
    simpan(q);
  };
  const hapus = () => {
    setP(KOSONG);
    simpan(null);
  };

  const l = LOWONGAN.find((x) => x.id === dipilih)!;
  const n = hitung(l, p);
  const berikutnya = langkahBerikutnya(p).slice(0, 3);

  return (
    <section className="v17-akar" aria-label="Peta bukti">
      <fieldset>
        <legend>1. Buktiku</legend>
        <p>Centang hanya kalau orang asing bisa membukanya lewat tautan.</p>
        {BUKTI.map((b) => (
          <label key={b.id}>
            <input type="checkbox" checked={p.punya.includes(b.id)}
              onChange={(e) => ubah({ punya: SEMUA.filter((id) => (id === b.id ? e.target.checked : p.punya.includes(id))) })} />
            <span>{b.nama}</span>
          </label>
        ))}
        <div className="v17-tahun">
          {([['software', 'Tahun kerja software'], ['web3', 'Tahun kerja web3']] as const).map(([bidang, nama]) => (
            <label key={bidang}>
              <span>{nama} (0 sampai 40)</span>
              <input type="number" inputMode="numeric" min={0} max={40} step={1} placeholder="0" value={p[bidang] || ''}
                onChange={(e) => ubah({ [bidang]: tahun(e.target.valueAsNumber) })} />
            </label>
          ))}
        </div>
        <label>
          <input type="checkbox" checked={p.gelar} onChange={(e) => ubah({ gelar: e.target.checked })} />
          <span>Punya gelar sarjana ilmu komputer atau bidang teknis terkait</span>
        </label>
        <button type="button" onClick={hapus}>Hapus isianku</button>
        <p><small>Isianmu hanya disimpan di browser ini dan tidak dikirim ke mana pun.</small></p>
      </fieldset>

      <fieldset>
        <legend>2. Lowongan</legend>
        {LOWONGAN.map((x) => (
          <label key={x.id}>
            <input type="radio" name={uid} checked={x.id === dipilih} onChange={() => setDipilih(x.id)} />
            <span>{x.nama} <small>{x.lokasi}</small></span>
          </label>
        ))}
        <p>
          <a href={l.url} target="_blank" rel="noreferrer">Baca posting aslinya<span className="v17-suara">: {l.nama} (tab baru)</span></a>
        </p>
        <p><small>Dibaca 27 Desember 2026, bisa sudah ditutup. Lokasi dan izin kerja periksa sendiri.</small></p>
      </fieldset>

      <h3>3. Syaratnya: {l.nama}</h3>
      <ul className="v17-syarat">
        {l.syarat.map((s) => {
          const st = status(s, p);
          return (
            <li key={s.teks} className={`v17-${st}`}>
              <span className="v17-ikon" aria-hidden="true">{TANDA_STATUS[st].ikon}</span>
              <div>
                <p>{s.teks}</p>
                <p><strong>{TANDA_STATUS[st].kata}.</strong> {keterangan(s, p, st)}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <h3>4. Ringkasan</h3>
      <p className="v17-ringkasan" aria-live="polite" aria-atomic="true">
        {n.ada} ada bukti, {n['bisa-dibuat']} bisa dibuat, {n['di-luar']} di luar portofolio.
      </p>

      <h3>5. Bukti berikutnya</h3>
      <p><small>Dihitung atas keenam lowongan, bukan hanya yang dipilih.</small></p>
      {berikutnya.length > 0 ? (
        <ol>
          {berikutnya.map(({ bukti, menutup }) => <li key={bukti.id}>{bukti.nama} menutup {menutup} syarat.</li>)}
        </ol>
      ) : <p>Semua syarat yang bisa ditunjukkan sudah punya bukti. Sisanya pengalaman kerja.</p>}

      <div className="v17-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>"Ada bukti" berarti ada karya yang bisa ditunjukkan, bukan berarti cukup menurut perusahaan.</li>
          <li>Syarat diringkas dan dipilih dari posting. Baca aslinya sebelum melamar.</li>
          <li>Semua syarat dihitung sama berat, padahal perusahaan tidak begitu.</li>
          <li>Hanya enam dari 22 posting yang dimuat.</li>
        </ul>
      </div>
    </section>
  );
}
