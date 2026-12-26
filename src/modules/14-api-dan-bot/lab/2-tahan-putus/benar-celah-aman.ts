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
    this.terakhir = Math.max(this.sekarang(), this.terakhir + 1);
    return this.terakhir;
  }
}

/** 2. Buku fill: mengembalikan hanya fill yang belum pernah diterima. */
export class BukuFill {
  waktuTerakhir = 0;
  private dilihat = new Set<string>();

  terima(fills: Fill[]): Fill[] {
    const baru: Fill[] = [];
    for (const f of fills) {
      const kunci = `${f.time} ${f.coin} ${f.tid}`;
      if (this.dilihat.has(kunci)) continue;
      this.dilihat.add(kunci);
      baru.push(f);
      this.waktuTerakhir = Math.max(this.waktuTerakhir, f.time);
    }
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
  private celah?: number;
  private mulaiPada = 0;
  private jeda = 1_000;
  private putusKe = 0;
  constructor(alat: Alat, user: string, saatFill: (f: Fill) => void) {
    this.alat = alat;
    this.user = user;
    this.saatFill = saatFill;
  }

  mulai() {
    this.mulaiPada = this.alat.sekarang();
    this.celah = this.mulaiPada;
    this.sambung();
  }

  private sambung() {
    const s = this.alat.bukaSoket();
    this.soket = s;
    s.saatBuka = () => {
      this.jeda = 1_000;
      for (const type of ['userFills', 'orderUpdates']) s.kirim({ method: 'subscribe', subscription: { type, user: this.user } });
      this.ping(s);
      void this.isiCelah();
    };
    s.saatPesan = (p) => {
      if (p.channel === 'userFills') this.catat(p.data.fills);
    };
    s.saatTutup = () => {
      this.soket = undefined;
      this.putusKe += 1;
      this.celah ??= this.buku.waktuTerakhir || this.mulaiPada;
      this.alat.nanti(this.jeda, () => this.sambung());
      this.jeda = Math.min(this.jeda * 2, 30_000);
    };
  }

  private catat(fills: Fill[]) {
    for (const f of this.buku.terima(fills)) this.saatFill(f);
  }

  private async isiCelah(): Promise<void> {
    if (this.celah === undefined) return;
    let mulai = this.celah;
    const saatIni = this.putusKe;
    try {
      for (;;) {
        const baris = await this.alat.tanyaInfo({ type: 'userFillsByTime', user: this.user, startTime: mulai });
        this.catat(baris);
        if (baris.length < 2000) break;
        mulai = baris.at(-1)!.time;
      }
      if (saatIni === this.putusKe) this.celah = undefined;
    } catch {
      this.alat.nanti(1_000, () => void this.isiCelah());
    }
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
      const j = await bursa.kirim(p);
      if (j.status === 'ok') return j;
    } catch {}
    const st = await bursa.status(p.cloid);
    if (st.status === 'order') return st;
  }
  throw new Error('menyerah');
}
