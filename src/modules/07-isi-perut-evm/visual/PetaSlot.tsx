import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { GAS_PER_SLOT, geser, JUMLAH_BYTE, jumlahSlot, PALING_SEDIKIT, susun, VARIABEL, yangPindahSlot } from './susun';
import './visual.css';

const PILIHAN = [2, 3, 4, 5];
const SLOT_AWAL = jumlahSlot(VARIABEL);
const ribuan = (n: number) => n.toLocaleString('id-ID');

export default function PetaSlot() {
  const uid = useId();
  const [urutan, setUrutan] = useState(VARIABEL);
  const [tebakan, setTebakan] = useState<number>();
  const [ditolak, setDitolak] = useState(false);
  const [terakhir, setTerakhir] = useState<{ nama: string; arah: -1 | 1; pindah: string[] }>();
  const tombol = useRef<Record<string, HTMLButtonElement | null>>({});

  // React memindahkan elemen barisnya, dan elemen yang dipindah kehilangan fokus.
  useLayoutEffect(() => {
    if (terakhir) tombol.current[terakhir.nama + terakhir.arah]?.focus({ preventScroll: true });
  }, [terakhir]);

  const letak = susun(urutan);
  const n = jumlahSlot(urutan);
  const ketemu = n === PALING_SEDIKIT;
  const slot = Array.from({ length: SLOT_AWAL }, (_, i) => {
    const isi = letak.filter((v) => v.slot === i);
    return { isi, kosong: 32 - isi.reduce((j, v) => j + v.byte, 0) };
  });

  function pindahkan(nama: string, arah: -1 | 1) {
    if (tebakan === undefined) return setDitolak(true);
    const baru = geser(urutan, nama, arah);
    if (baru === urutan) return;
    setTerakhir({ nama, arah, pindah: yangPindahSlot(urutan, baru) });
    setUrutan(baru);
  }
  function ulangi() {
    setUrutan(VARIABEL);
    setTebakan(undefined);
    setDitolak(false);
    setTerakhir(undefined);
  }

  return (
    <section className="pt-akar" aria-label="Peta slot">
      <div className="pt-isi">
        <div className="pt-kendali">
          <fieldset className={`pt-tebak ${ditolak ? 'pt-kurang' : ''}`}>
            <legend>Tebak dulu. Kalau urutannya boleh diubah, paling sedikit berapa slot?</legend>
            {PILIHAN.map((p) => (
              <label key={p}><input type="radio" name={uid} checked={tebakan === p} disabled={!!terakhir} onChange={() => { setTebakan(p); setDitolak(false); }} /> {p}</label>
            ))}
          </fieldset>

          <ol className="pt-daftar" aria-label="Urutan variabel di kontrak">
            {urutan.map((v, i) => (
              <li key={v.nama} className={terakhir?.nama === v.nama ? 'pt-baru' : ''}>
                <code>{v.tipe} <b>{v.nama}</b>;</code>
                <small>{v.byte} byte</small>
                {([-1, 1] as const).map((arah) => (
                  <button key={arah} ref={(el) => { tombol.current[v.nama + arah] = el; }}
                    aria-label={`${arah < 0 ? 'Naikkan' : 'Turunkan'} ${v.nama}`}
                    aria-disabled={tebakan === undefined || (arah < 0 ? i === 0 : i === urutan.length - 1)}
                    aria-describedby={tebakan === undefined ? `${uid}k` : undefined}
                    onClick={() => pindahkan(v.nama, arah)}>{arah < 0 ? '↑' : '↓'}</button>
                ))}
              </li>
            ))}
          </ol>

          <div className={`pt-kabar ${terakhir && ketemu ? 'pt-ketemu' : ''}`}>
            <div id={`${uid}k`} role="status">
              {!terakhir
                ? <p className={ditolak ? 'pt-ditolak' : ''}>{tebakan === undefined ? 'Pilih tebakanmu dulu, baru urutkan variabelnya.' : 'Sekarang urutkan dengan ↑ dan ↓. Cari slot paling sedikit.'}</p>
                : <>
                    <p>{terakhir.nama} {terakhir.arah < 0 ? 'naik' : 'turun'}. {terakhir.pindah.length ? `Pindah slot: ${terakhir.pindah.join(', ')}.` : 'Tidak ada yang pindah slot.'}</p>
                    <p>
                      <b>{ketemu ? `✓ ${n} slot, paling sedikit.` : `${n} slot.`}</b>{' '}
                      {ketemu
                        ? `${tebakan === n ? 'Tebakanmu tepat.' : `Tebakanmu ${tebakan}.`} Tiga variabel kecil yang berurutan berbagi satu slot. Kelimanya ${JUMLAH_BYTE} byte, jadi ${n - 1} slot (${(n - 1) * 32} byte) tidak cukup. Hemat sekitar ${ribuan((SLOT_AWAL - n) * GAS_PER_SLOT)} gas dari urutan awal.`
                        : tebakan === n ? 'Sama dengan tebakanmu, tetapi masih bisa lebih sedikit.' : 'Masih bisa lebih sedikit.'}
                    </p>
                  </>}
            </div>
            <button onClick={ulangi}>Ulangi</button>
          </div>
        </div>

        <div className="pt-gambar">
          <p className="pt-hasil"><b>{n} slot</b> <span>x {ribuan(GAS_PER_SLOT)} = sekitar <b>{ribuan(n * GAS_PER_SLOT)} gas</b> untuk mengisi pertama kali</span></p>
          <p className="pt-skala" aria-hidden="true"><span>letak 31</span><span>← diisi dari kanan</span><span>letak 0</span></p>
          <div className="pt-peta" role="img" aria-label={slot.slice(0, n).map((s, i) => `Slot ${i}: ${s.isi.map((v) => `${v.nama} ${v.byte} byte mulai letak ${v.letak}`).join(', ')}, ${s.kosong} byte kosong.`).join(' ')}>
            {slot.map((s, i) => (
              <div key={i} className={`pt-slot ${i < n ? '' : 'pt-bebas'}`}>
                <p><b>slot {i}</b> <span>{i >= n ? 'tidak dipakai' : s.kosong ? `${s.kosong} byte kosong` : 'penuh'}</span></p>
                <i />
              </div>
            ))}
            {/* Urutan elemen di sini tetap, supaya transisi CSS berjalan dari letak lama ke letak baru. */}
            {VARIABEL.map(({ nama }) => {
              const v = letak.find((x) => x.nama === nama)!;
              return (
                <span key={nama} className={`pt-kotak pt-${nama} ${terakhir?.pindah.includes(nama) ? 'pt-pindah' : ''}`} style={{ '--slot': v.slot, '--letak': v.letak, '--byte': v.byte } as CSSProperties}>
                  <b>{nama}</b>
                </span>
              );
            })}
          </div>
          <p className="pt-kunci" aria-hidden="true"><i /> byte kosong <i className="pt-k-pindah" /> baru pindah slot</p>
        </div>
      </div>

      <aside className="pt-sederhana">
        <h3>Yang disederhanakan</h3>
        <ul>
          <li>Gasnya perkiraan: hanya biaya mengisi slot yang masih 0, dan kelimanya diisi dalam satu transaksi. Untuk urutan awal, simulator mengukur 110.845 gas.</li>
          <li>Hanya tipe sederhana. Struct, array, mapping, dan string punya aturan letak sendiri.</li>
        </ul>
      </aside>
    </section>
  );
}
