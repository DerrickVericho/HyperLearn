// Klien yang tahan putus. Jaringan, jam, dan timer disuntikkan lewat Alat, supaya tes bisa memutus sambungan kapan saja.

export type Fill = { coin: string; px: string; sz: string; side: 'B' | 'A'; time: number; oid: number; tid: number };
export type DataFill = { isSnapshot?: boolean; user: string; fills: Fill[] };
export type Pesan = { channel: 'userFills'; data: DataFill } | { channel: 'pong' } | { channel: 'subscriptionResponse' | 'orderUpdates'; data: unknown };

export interface Soket {
  kirim(isi: object): void; // error kalau belum terbuka
  saatBuka: () => void;
  saatPesan: (pesan: Pesan) => void;
  saatTutup: () => void;
}
export interface Alat {
  sekarang(): number; // milidetik
  bukaSoket(): Soket; // belum terbuka sampai saatBuka dipanggil
  tanyaInfo(badan: { type: 'userFillsByTime'; user: string; startTime: number }): Promise<Fill[]>; // terlama dulu, paling banyak 2000
  nanti(ms: number, fungsi: () => void): void; // seperti setTimeout
}

export type Permintaan = { nonce: number; cloid: string; aksi: unknown }; // sudah ditandatangani
export type JawabanKirim = { status: 'ok' } | { status: 'err'; response: string };
export type StatusPesanan = { status: 'order'; order: { status: string } } | { status: 'unknownOid' };
export interface Bursa {
  kirim(p: Permintaan): Promise<JawabanKirim>; // melempar Error kalau waktu habis
  status(cloid: string): Promise<StatusPesanan>;
}

/** 1. Nonce: waktu sekarang, tetapi selalu lebih besar dari yang terakhir. */
export class PembuatNonce {
  private terakhir = 0;
  private sekarang: () => number;

  constructor(sekarang: () => number) {
    this.sekarang = sekarang;
  }

  berikutnya(): number {
    const t = this.sekarang();
    this.terakhir = t > this.terakhir ? t : this.terakhir + 1;
    return this.terakhir;
  }
}

/** 2. Buku fill: mengembalikan hanya fill yang belum pernah diterima. */
export class BukuFill {
  private sudah: Fill[] = [];
  private kembar = (a: Fill, b: Fill) => a.tid === b.tid && a.time === b.time && a.coin === b.coin;
  waktuTerakhir = 0;

  terima(fills: Fill[]): Fill[] {
    const baru = fills.filter((f, i) => !this.sudah.some((x) => this.kembar(f, x)) && fills.findIndex((x) => this.kembar(f, x)) === i);
    this.sudah = this.sudah.concat(baru);
    this.waktuTerakhir = baru.reduce((t, f) => (f.time > t ? f.time : t), this.waktuTerakhir);
    return baru;
  }
}

/** 3. Klien: menyambung, berlangganan, menyambung ulang, dan mengisi celah. */
export class Klien {
  private alat: Alat;
  private user: string;
  private saatFill: (f: Fill) => void;
  private buku = new BukuFill();
  private soket?: Soket;
  private gagal = 0;
  private celahSejak?: number; // data sebelum waktu ini sudah lengkap

  constructor(alat: Alat, user: string, saatFill: (f: Fill) => void) {
    this.alat = alat;
    this.user = user;
    this.saatFill = saatFill;
  }

  mulai() {
    this.celahSejak = this.alat.sekarang();
    this.sambung();
  }

  private sambung() {
    const s = this.alat.bukaSoket();
    this.soket = s;
    s.saatBuka = () => {
      this.gagal = 0;
      for (const type of ['userFills', 'orderUpdates']) s.kirim({ method: 'subscribe', subscription: { type, user: this.user } });
      void this.isiCelah(s);
      this.ping(s);
    };
    s.saatPesan = (p) => {
      if (p.channel === 'userFills') this.catat(p.data.fills);
    };
    s.saatTutup = () => {
      this.soket = undefined;
      this.celahSejak ??= this.buku.waktuTerakhir;
      this.alat.nanti(Math.min(1000 * 2 ** this.gagal++, 30_000), () => this.sambung());
    };
  }

  private async isiCelah(s: Soket) {
    if (this.celahSejak === undefined) return;
    let dari = this.celahSejak;
    try {
      for (;;) {
        const halaman = await this.alat.tanyaInfo({ type: 'userFillsByTime', user: this.user, startTime: dari });
        this.catat(halaman);
        const akhir = halaman.at(-1)?.time ?? dari;
        if (halaman.length < 2000 || akhir === dari) break;
        dari = akhir;
      }
      if (this.soket === s) this.celahSejak = undefined;
    } catch {
      this.alat.nanti(1000, () => { if (this.soket === s) void this.isiCelah(s); });
    }
  }

  private catat(fills: Fill[]) {
    for (const f of this.buku.terima(fills)) this.saatFill(f);
  }

  // Server menutup sambungan yang diam 60 detik.
  private ping(s: Soket) {
    this.alat.nanti(50_000, () => {
      if (this.soket !== s) return;
      s.kirim({ method: 'ping' });
      this.ping(s);
    });
  }
}

/** 4. Kirim pesanan tanpa risiko terpasang dua kali. */
export async function kirimAman(bursa: Bursa, p: Permintaan): Promise<JawabanKirim | StatusPesanan> {
  for (let i = 0; i < 3; i++) {
    try {
      const jawaban = await bursa.kirim(p);
      if (jawaban.status === 'ok') return jawaban;
    } catch {
      // Waktu habis: pesanan mungkin sudah sampai. Tanyakan dulu.
    }
    const status = await bursa.status(p.cloid);
    if (status.status !== 'unknownOid') return status;
  }
  throw new Error(`Status pesanan ${p.cloid} belum pasti`);
}
