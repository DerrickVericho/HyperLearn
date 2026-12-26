import { solidity } from '@replit/codemirror-lang-solidity';
import { basicSetup, EditorView } from 'codemirror';
import { useEffect, useRef, useState } from 'react';
import type { HasilLab } from '../mesin/lab';
import { typescript } from './sorot-ts';
import './Lab.css';

interface Props {
  /** Pengenal unik untuk menyimpan kode pelajar, biasanya nama folder modul. */
  id: string;
  awal: string;
  tes: string;
  /** Isi petunjuk.md: daftar bernomor, satu petunjuk per baris, dari umum ke spesifik. */
  petunjuk: string;
  /** Lab TypeScript memakai tes.ts dan kode pelajar tersedia sebagai './lab'. */
  bahasa?: 'solidity' | 'ts';
}

type Status = { jenis: 'diam' } | { jenis: 'jalan' } | { jenis: 'hasil'; hasil: HasilLab } | { jenis: 'gagal'; pesan: string };

// Mesinnya besar, jadi hanya yang dipakai yang dimuat.
async function uji(bahasa: Props['bahasa'], kode: string, tes: string): Promise<HasilLab> {
  if (bahasa === 'ts') return (await import('../mesin/lab-ts-browser')).jalankanLabTsBrowser(kode, tes);
  const [{ jalankanLab }, { solcBrowser }] = await Promise.all([import('../mesin/lab'), import('../mesin/solc-browser')]);
  return jalankanLab(solcBrowser, kode, tes);
}

export default function Lab({ id, awal, tes, petunjuk, bahasa = 'solidity' }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView>(null);
  const petunjukRef = useRef<HTMLOListElement>(null);
  const [status, setStatus] = useState<Status>({ jenis: 'diam' });
  const [terbuka, setTerbuka] = useState(0);
  const daftarPetunjuk = [...petunjuk.matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => m[1].replaceAll('`', ''));
  const kunci = `hyperlearn:lab:${id}`;

  useEffect(() => {
    const view = new EditorView({
      doc: localStorage.getItem(kunci) ?? awal,
      parent: wadah.current!,
      extensions: [
        basicSetup,
        bahasa === 'ts' ? typescript : solidity,
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': `Editor kode ${bahasa === 'ts' ? 'TypeScript' : 'Solidity'}` }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) localStorage.setItem(kunci, u.state.doc.toString());
        }),
      ],
    });
    editor.current = view;
    return () => view.destroy();
  }, [kunci, awal, bahasa]);

  async function jalankan() {
    if (status.jenis === 'jalan') return;
    setStatus({ jenis: 'jalan' });
    try {
      const hasil = await uji(bahasa, editor.current!.state.doc.toString(), tes);
      setStatus({ jenis: 'hasil', hasil });
    } catch (e) {
      setStatus({ jenis: 'gagal', pesan: e instanceof Error ? e.message : String(e) });
    }
  }

  function bukaPetunjuk() {
    setTerbuka(terbuka + 1);
    if (terbuka + 1 === daftarPetunjuk.length) petunjukRef.current?.focus(); // tombolnya hilang setelah ini
  }

  function ulangi() {
    if (!confirm('Kembalikan ke kode awal? Kode yang kamu tulis di lab ini akan hilang.')) return;
    const view = editor.current!;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: awal } });
    setStatus({ jenis: 'diam' });
  }

  return (
    <section className="lab" aria-label="Lab kode">
      <div ref={wadah} className="lab-editor" />
      <div className="lab-hasil">
        <div className="lab-tombol">
          <button className="utama" onClick={jalankan} aria-disabled={status.jenis === 'jalan'}>
            {status.jenis === 'jalan' ? 'Menjalankan...' : 'Jalankan tes'}
          </button>
          <button onClick={ulangi}>Kembalikan kode awal</button>
        </div>
        <div role="status">
          {status.jenis === 'diam' && <p>Lengkapi {bahasa === 'ts' ? 'kodenya' : 'kontraknya'}, lalu jalankan tes.</p>}
          {status.jenis === 'gagal' && <p className="salah">{status.pesan}</p>}
          {status.jenis === 'hasil' && <Hasil {...status.hasil} />}
        </div>
        <ol className="lab-petunjuk" aria-live="polite" ref={petunjukRef} tabIndex={-1}>
          {daftarPetunjuk.slice(0, terbuka).map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
        {terbuka < daftarPetunjuk.length && (
          <button onClick={bukaPetunjuk}>
            Buka petunjuk {terbuka + 1} dari {daftarPetunjuk.length}
          </button>
        )}
      </div>
    </section>
  );
}

function Hasil({ terkompilasi, galat, tes, lulus }: HasilLab) {
  const lulusan = tes.filter((t) => t.lulus).length;
  const catatan = galat
    .filter((g) => g.tingkat === (terkompilasi ? 'warning' : 'error'))
    .map((g, i) => <pre key={i}>{g.pesan}</pre>);
  return (
    <>
      <p className={lulus ? 'benar' : 'salah'}>
        {terkompilasi ? `${lulusan} dari ${tes.length} tes lulus` : 'Kode belum bisa di-compile. Tes belum dijalankan'}
      </p>
      <ul>
        {tes.map((t) => (
          <li key={t.nama}>
            <strong>{t.lulus ? 'Lulus' : 'Gagal'}</strong> <code>{t.nama}</code>
            {t.sebab && <div className="salah">{t.sebab}</div>}
          </li>
        ))}
      </ul>
      {/* Selama tes belum lulus, peringatan dilipat: berguna sebagai petunjuk, tetapi bukan hal pertama yang dibaca. */}
      {terkompilasi && !lulus && catatan.length > 0 ? (
        <details>
          <summary>Peringatan compiler ({catatan.length})</summary>
          {catatan}
        </details>
      ) : catatan}
    </>
  );
}
