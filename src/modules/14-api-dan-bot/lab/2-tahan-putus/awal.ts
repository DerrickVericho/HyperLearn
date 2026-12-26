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
    this.terakhir = this.sekarang();
    return this.terakhir; // TODO: tetap naik walau dipanggil dua kali dalam milidetik yang sama, atau jamnya mundur
  }
}

/** 2. Buku fill: mengembalikan hanya fill yang belum pernah diterima. */
export class BukuFill {
  waktuTerakhir = 0;

  terima(fills: Fill[]): Fill[] {
    // TODO: saring yang sudah pernah diterima, dan perbarui waktuTerakhir
    return fills;
  }
}

/** 3. Klien: menyambung, berlangganan, menyambung ulang, dan mengisi celah. */
export class Klien {
  private alat: Alat;
  private user: string;
  private saatFill: (f: Fill) => void;
  private buku = new BukuFill();
  private soket?: Soket;
  constructor(alat: Alat, user: string, saatFill: (f: Fill) => void) {
    this.alat = alat;
    this.user = user;
    this.saatFill = saatFill;
  }

  mulai() {
    this.sambung();
  }

  private sambung() {
    const s = this.alat.bukaSoket();
    this.soket = s;
    s.saatBuka = () => {
      // TODO: langganan userFills dan orderUpdates
      this.ping(s);
      // TODO: isi celah sejak data terakhir yang lengkap
    };
    s.saatPesan = (p) => {
      if (p.channel === 'userFills') this.catat(p.data.fills);
    };
    s.saatTutup = () => {
      this.soket = undefined;
      // TODO: sambung lagi lewat this.alat.nanti, dengan jeda yang membesar
    };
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
  return bursa.kirim(p); // TODO: kalau waktu habis atau err, tanyakan statusnya sebelum mengirim lagi
}
