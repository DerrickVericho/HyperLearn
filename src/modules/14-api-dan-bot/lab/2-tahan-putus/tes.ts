import { BukuFill, kirimAman, Klien, PembuatNonce } from './lab';
import type { Alat, Bursa, Fill, Permintaan, Pesan, Soket, StatusPesanan } from './lab';

const ANI = '0x00000000000000000000000000000000000a11ce';
const T0 = 1798300000000;
const fill = (time: number, tid: number, lain: Partial<Fill> = {}): Fill => ({ coin: 'ETH', px: '1583.1', sz: '0.01', side: 'B', time, oid: 9000 + tid, tid, ...lain });
const sama = (dapat: unknown, harap: unknown, pesan: string) => {
  const [d, h] = [JSON.stringify(dapat), JSON.stringify(harap)];
  if (d !== h) throw new Error(`${pesan}. Harapan ${h}, dapat ${d}`);
};

/** Dunia tiruan: jam, timer, server websocket, dan info API yang bisa dirusak. */
class Dunia {
  jam = T0;
  hidup = true;
  galatInfo = 0;
  jedaInfo = 0; // milidetik sebelum jawaban info API tiba
  riwayat: Fill[] = []; // semua fill di server, terlama dulu
  soket?: Soket & { terbuka: boolean; terkirim: any[] };
  sambungan = 0;
  tanya: number[] = [];
  diterima: Fill[] = [];
  private timer: { pada: number; fungsi: () => void }[] = [];

  alat: Alat = {
    sekarang: () => this.jam,
    nanti: (ms, fungsi) => void this.timer.push({ pada: this.jam + ms, fungsi }),
    bukaSoket: () => {
      this.sambungan++;
      if (this.sambungan > 1000) throw new Error('Klien menyambung ulang tanpa jeda');
      const s = {
        terbuka: false, terkirim: [] as any[], saatBuka: () => {}, saatPesan: (_: Pesan) => {}, saatTutup: () => {},
        kirim(isi: any) {
          if (!s.terbuka) throw new Error('kirim() dipanggil sebelum saatBuka');
          s.terkirim.push(isi);
        },
      };
      this.soket = s;
      this.alat.nanti(50, () => {
        if (!this.hidup) return s.saatTutup();
        s.terbuka = true;
        s.saatBuka();
        s.saatPesan({ channel: 'subscriptionResponse', data: {} });
        s.saatPesan({ channel: 'pong' });
        if (s.terkirim.some((x) => x.subscription?.type === 'userFills')) s.saatPesan({ channel: 'userFills', data: { isSnapshot: true, user: ANI, fills: this.riwayat.slice(-30) } });
      });
      return s;
    },
    tanyaInfo: async ({ startTime }) => {
      this.tanya.push(startTime);
      if (this.tanya.length > 50) throw new Error('Klien bertanya ke info API tanpa henti');
      if (this.galatInfo > 0) { this.galatInfo--; throw new Error('429'); }
      const isi = this.riwayat.filter((f) => f.time >= startTime).slice(0, 2000);
      if (this.jedaInfo) await new Promise<void>((selesai) => this.alat.nanti(this.jedaInfo, selesai));
      return isi;
    },
  };

  async maju(ms: number) {
    const sampai = this.jam + ms;
    for (;;) {
      for (let i = 0; i < 30; i++) await Promise.resolve();
      const t = this.timer.filter((x) => x.pada <= sampai).sort((a, b) => a.pada - b.pada)[0];
      if (!t) break;
      this.timer.splice(this.timer.indexOf(t), 1);
      this.jam = Math.max(this.jam, t.pada);
      t.fungsi();
    }
    this.jam = sampai;
  }
  /** Fill terjadi di server. Kalau sambungan hidup dan berlangganan, langsung didorong tanpa isSnapshot. */
  terjadi(...fills: Fill[]) {
    this.riwayat.push(...fills);
    const s = this.soket;
    if (s?.terbuka && s.terkirim.some((x) => x.subscription?.type === 'userFills')) s.saatPesan({ channel: 'userFills', data: { user: ANI, fills } });
  }
  putus() {
    const s = this.soket!;
    s.terbuka = false;
    s.saatTutup();
  }
  async mulai() {
    new Klien(this.alat, ANI, (f) => this.diterima.push(f)).mulai();
    await this.maju(100);
  }
  periksa(pesan: string) {
    const tid = (f: Fill[]) => f.map((x) => x.tid).sort((a, b) => a - b);
    const [d, h] = [tid(this.diterima), tid(this.riwayat)];
    const ganda = d.length - new Set(d).size;
    if (ganda) throw new Error(`${pesan}: ${ganda} fill terhitung lebih dari sekali`);
    const hilang = h.filter((x) => !d.includes(x));
    if (hilang.length) throw new Error(`${pesan}: ${hilang.length} dari ${h.length} fill hilang, yang pertama tid ${hilang[0]}`);
  }
}
const deret = (n: number, mulai: number, jarak: number, tid: number) => Array.from({ length: n }, (_, i) => fill(mulai + i * jarak, tid + i));

export function test_1_nonce_selalu_naik() {
  let jam = 5000;
  const n = new PembuatNonce(() => jam);
  sama([n.berikutnya(), n.berikutnya(), n.berikutnya()], [5000, 5001, 5002], 'Tiga nonce dalam milidetik yang sama harus berbeda dan naik');
  jam = 9000;
  sama(n.berikutnya(), 9000, 'Setelah jam maju, nonce mengikuti jam');
  jam = 8000;
  sama(n.berikutnya(), 9001, 'Jam mundur tidak boleh membuat nonce mundur');
}

export function test_2_buku_menyaring_kembar() {
  const b = new BukuFill();
  sama(b.terima([fill(100, 1), fill(100, 2)]).map((f) => f.tid), [1, 2], 'Dua fill baru harus dikembalikan');
  sama(b.terima([fill(100, 2), fill(120, 3), fill(120, 3)]).map((f) => f.tid), [3], 'Fill yang sama hanya boleh dikembalikan sekali');
  sama(b.waktuTerakhir, 120, 'waktuTerakhir adalah waktu fill terbaru');
  b.terima([fill(110, 4)]);
  sama(b.waktuTerakhir, 120, 'Fill lama yang datang belakangan, misalnya dari REST, tidak memundurkan waktuTerakhir');
}

export function test_3_kunci_fill() {
  const b = new BukuFill();
  sama(b.terima([fill(100, 1, { oid: 7 }), fill(100, 2, { oid: 7 })]).length, 2, 'Satu pesanan (oid) bisa terisi beberapa kali. Itu fill yang berbeda');
  sama(b.terima([fill(100, 1, { coin: 'BTC' }), fill(101, 1)]).length, 2, 'tid yang sama pada coin atau waktu lain adalah fill lain. Pakai time, coin, dan tid bersama-sama');
}

export async function test_4_langganan_dan_update() {
  const d = new Dunia();
  d.riwayat = [fill(T0 - 500, 1)];
  await d.mulai();
  const jenis = d.soket!.terkirim.map((x) => x.subscription?.type).sort();
  sama(jenis, ['orderUpdates', 'userFills'], 'Setelah terbuka, kirim dua langganan');
  sama(d.diterima.length, 1, 'Fill dari snapshot juga harus diteruskan');
  d.terjadi(fill(T0 + 200, 2));
  d.periksa('Update biasa tidak membawa field isSnapshot');
}

export async function test_5_putus_sebentar() {
  const d = new Dunia();
  await d.mulai();
  d.terjadi(...deret(40, T0 + 100, 10, 1));
  await d.maju(1000);
  d.putus();
  d.terjadi(...deret(5, T0 + 1200, 10, 41));
  await d.maju(8000);
  if (d.sambungan < 2) throw new Error('Klien tidak menyambung ulang setelah putus');
  if (!d.soket!.terkirim.length) throw new Error('Sambungan baru tidak membawa langganan lama. Kirim lagi semua langganan');
  d.terjadi(fill(d.jam, 46));
  d.periksa('Setelah putus sebentar');
  if (d.tanya.at(-1)! <= T0) throw new Error('Celah lama sudah terisi, tetapi kamu tetap meminta dari saat mulai(). Hapus titik awal setelah celahnya terisi, supaya permintaan tidak terus membesar');
}

export async function test_6_putus_lama() {
  const d = new Dunia();
  await d.mulai();
  d.terjadi(...deret(10, T0 + 100, 10, 1));
  await d.maju(1000);
  d.putus();
  d.terjadi(...deret(200, T0 + 1200, 10, 11));
  await d.maju(8000);
  d.periksa('Snapshot hanya memuat 30 fill, sisanya diambil dari userFillsByTime');
}

export async function test_7_milidetik_yang_sama() {
  const d = new Dunia();
  await d.mulai();
  d.terjadi(fill(T0 + 500, 1), fill(T0 + 500, 2));
  await d.maju(600);
  d.putus();
  d.terjadi(fill(T0 + 500, 3), ...deret(60, T0 + 800, 5, 4));
  await d.maju(8000);
  d.periksa('Fill pada milidetik terakhir sebelum putus');
}

export async function test_8_lebih_dari_2000() {
  const d = new Dunia();
  await d.mulai();
  d.terjadi(fill(T0 + 100, 1));
  await d.maju(200);
  d.putus();
  // Baris ke-2000 dan ke-2001 jatuh pada milidetik yang sama.
  d.terjadi(...Array.from({ length: 4500 }, (_, i) => fill(T0 + 300 + Math.floor(i / 7), i + 2)));
  await d.maju(10_000);
  d.periksa('Satu jawaban paling banyak 2000 baris');
}

export async function test_9_isi_celah_gagal() {
  const d = new Dunia();
  await d.mulai();
  d.terjadi(fill(T0 + 100, 1));
  await d.maju(1000);
  d.putus();
  d.terjadi(...deret(100, T0 + 1200, 5, 2));
  d.galatInfo = 99;
  await d.maju(8000);
  d.putus();
  d.galatInfo = 0;
  await d.maju(15_000);
  d.periksa('Info API gagal, lalu sambungan putus lagi. Celah lama tetap harus terisi');

  const e = new Dunia();
  await e.mulai();
  e.terjadi(fill(T0 + 100, 1));
  await e.maju(1000);
  e.putus();
  e.jedaInfo = 500;
  await e.maju(1200); // tersambung lagi, info API belum menjawab
  e.putus();
  e.terjadi(...deret(100, e.jam, 1, 2));
  await e.maju(15_000);
  e.periksa('Sambungan putus lagi saat info API belum menjawab. Jawaban yang datang sesudahnya tidak memuat fill baru, jadi titik awalnya belum boleh dihapus');
}

export async function test_10_server_mati() {
  const d = new Dunia();
  await d.mulai();
  d.terjadi(fill(T0 + 100, 1));
  await d.maju(200);
  d.hidup = false;
  d.putus();
  await d.maju(60_000);
  const n = d.sambungan - 1;
  if (n < 2) throw new Error('Klien berhenti mencoba setelah satu kegagalan');
  if (n > 30) throw new Error(`${n} sambungan baru dalam 60 detik. Batasnya 30 per menit per IP`);
  await d.maju(540_000);
  d.hidup = true;
  d.terjadi(fill(d.jam, 2));
  await d.maju(40_000);
  d.periksa('Server hidup lagi setelah 10 menit, klien harus pulih dalam 40 detik');
  d.putus();
  await d.maju(10_000);
  if (!d.soket!.terbuka) throw new Error('Sesudah berhasil tersambung, putus berikutnya masih menunggu lama. Kembalikan jeda ke awal setiap kali sambungan terbuka');
}

/** Bursa tiruan: jadwal menentukan nasib tiap kiriman. */
class BursaTiruan implements Bursa {
  terpasang: string[] = [];
  nonce = new Set<number>();
  kiriman = 0;
  constructor(private jadwal: ('ok' | 'hilang' | 'jawaban hilang')[]) {}
  async kirim(p: Permintaan) {
    const nasib = this.jadwal[this.kiriman++] ?? 'ok';
    if (nasib === 'hilang') throw new Error('waktu habis');
    if (this.nonce.has(p.nonce)) return { status: 'err' as const, response: 'nonce sudah dipakai (teks tiruan)' };
    this.nonce.add(p.nonce);
    this.terpasang.push(p.cloid);
    if (nasib === 'jawaban hilang') throw new Error('waktu habis');
    return { status: 'ok' as const };
  }
  lambat = 0; // berapa kali status masih menjawab unknownOid
  async status(cloid: string): Promise<StatusPesanan> {
    if (this.lambat-- > 0 || !this.terpasang.includes(cloid)) return { status: 'unknownOid' };
    return { status: 'order', order: { status: 'open' } };
  }
}
const P: Permintaan = { nonce: T0, cloid: '0x000000000000000000000000000119c7', aksi: {} };

export async function test_11_kirim_sekali() {
  const b = new BursaTiruan(['ok']);
  sama(await kirimAman(b, P), { status: 'ok' }, 'Jawaban ok langsung dikembalikan');
  sama(b.kiriman, 1, 'Pesanan yang sudah ok tidak dikirim lagi');
}

export async function test_12_jawaban_hilang() {
  const b = new BursaTiruan(['jawaban hilang']);
  sama(await kirimAman(b, P), { status: 'order', order: { status: 'open' } }, 'Pesanan sudah terpasang walau jawabannya hilang. Kembalikan statusnya');
  sama(b.kiriman, 1, 'Tanyakan statusnya lewat cloid sebelum mengirim lagi');
}

export async function test_13_pesanan_hilang() {
  const b = new BursaTiruan(['hilang', 'hilang', 'ok']);
  sama(await kirimAman(b, P), { status: 'ok' }, 'Pesanan yang tidak pernah sampai harus dikirim lagi');
  sama(b.terpasang.length, 1, 'Harus ada tepat satu pesanan');
}

export async function test_14_status_terlambat() {
  const b = new BursaTiruan(['jawaban hilang']);
  b.lambat = 1;
  const hasil = await kirimAman(b, P);
  sama(b.terpasang.length, 1, 'Pesanan terpasang dua kali. Kirim ulang permintaan yang sama persis, dengan nonce yang sama');
  sama(hasil, { status: 'order', order: { status: 'open' } }, 'Kiriman ulang dijawab err karena nonce-nya sudah dipakai, padahal pesanannya terpasang. Sesudah err, tanya statusnya');
}

export async function test_15_menyerah() {
  const b = new BursaTiruan(['hilang', 'hilang', 'hilang', 'ok']);
  let galat = false;
  await kirimAman(b, P).catch(() => { galat = true; });
  if (!galat) throw new Error('Setelah tiga kiriman tanpa kepastian, lempar Error. Jangan mengaku berhasil');
  sama(b.kiriman, 3, 'Batasi sampai tiga kiriman');
}
