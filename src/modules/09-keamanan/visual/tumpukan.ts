// Urutan panggilan contoh/CallStack.sol sebagai daftar keadaan. Angkanya dari brief, dalam HYPE.
export type Versi = 'tanpa' | 'satu' | 'dua' | 'catat';
export const VERSI: [Versi, string][] = [
  ['satu', 'Kunci di withdrawAll saja'],
  ['dua', 'Kunci di dua fungsi'],
  ['catat', 'Kunci di dua fungsi, catat dulu'],
  ['tanpa', 'Pembanding: tanpa kunci'],
];

export interface Keadaan {
  bank: number;
  /** HYPE di tangan kontrak Budi. */
  budi: number;
  catatan: { ani: number; budi: number; rekan: number };
  /** null kalau versi ini tidak punya kunci. */
  kunci: boolean | null;
  anggota: boolean;
}
export interface Coba {
  pintu: string;
  masuk: boolean;
  alasan?: string;
}
export interface Langkah extends Keadaan {
  /** Dari yang paling bawah. Yang terakhir sedang berjalan. */
  tumpukan: string[];
  /** id baris kode yang aktif. */
  baris: string;
  ket: string;
  /** Ada kalau langkah ini hasil percobaan masuk lagi. Harus ditebak sebelum maju ke sini. */
  coba?: Coba;
}

export function jejak(versi: Versi): Langkah[] {
  const k: Keadaan = { bank: 6, budi: 0, catatan: { ani: 4, budi: 2, rekan: 0 }, kunci: versi === 'tanpa' ? null : false, anggota: false };
  const tumpukan = ['Budi: start()'];
  const hasil: Langkah[] = [];
  const catat = (baris: string, ket: string, coba?: Coba) =>
    hasil.push({ ...k, catatan: { ...k.catatan }, tumpukan: [...tumpukan], baris, ket, coba });
  const kirim = () => { k.bank -= 2; k.budi += 2; };

  catat('mulai', 'Ani menyimpan 4 HYPE, kontrak Budi 2 HYPE. Budi akan menarik semua miliknya.');

  if (versi === 'tanpa') {
    tumpukan.push('Bank: withdrawAll()');
    catat('kirim', 'withdrawAll() membaca catatan Budi (2), lalu akan mengirim HYPE. Catatan belum diubah.');
    for (let ke = 1; ke <= 2; ke++) {
      kirim();
      tumpukan.push('Budi: receive()');
      catat('lagi', 'HYPE tiba, jadi receive() berjalan. Ia akan memanggil withdrawAll() lagi.');
      tumpukan.push('Bank: withdrawAll()');
      catat('cek', 'Masuk. Catatan Budi masih 2, jadi bank akan mengirim 2 HYPE lagi.', { pintu: 'withdrawAll()', masuk: true });
    }
    kirim();
    tumpukan.push('Budi: receive()');
    catat('lagi', 'HYPE tiba untuk ketiga kalinya. Isi bank 0, jadi syarat if di receive() tidak terpenuhi.');
    tumpukan.length = 1;
    k.catatan.budi = 0;
    catat('nol', 'Semua panggilan selesai berurutan dari atas. Baru sekarang catatan Budi dinolkan. Catatan Ani tetap 4, tetapi HYPE-nya sudah tidak ada.');
    return hasil;
  }

  tumpukan.push('Bank: withdrawAll()');
  k.kunci = true;
  catat('kunci', 'withdrawAll() menyalakan kunci.');
  if (versi === 'catat') {
    k.catatan.budi = 0;
    catat('nol', 'Catatan Budi dinolkan dulu, sebelum HYPE dikirim.');
  }
  kirim();
  tumpukan.push('Budi: receive()');
  catat('r-withdraw', 'HYPE tiba, jadi receive() berjalan. withdrawAll() yang pertama belum selesai. Percobaan 1: withdrawAll() lagi.');

  function percobaan(nama: string, baris: string, ket: string, coba: Coba) {
    tumpukan.push(nama);
    catat(baris, ket, coba);
    tumpukan.pop();
  }
  const terkunci = (pintu: string): Coba => ({ pintu, masuk: false, alasan: 'locked' });

  percobaan('Bank: withdrawAll()', 'cek-kunci', 'Ditolak, "locked". Kunci masih menyala.', terkunci('withdrawAll()'));
  catat('r-join', 'Kembali di receive(). Percobaan 2: join() di Club, kontrak lain. Syaratnya catatan minimal 2 HYPE.');

  if (k.catatan.budi >= 2) {
    k.anggota = true;
    percobaan('Club: join()', 'anggota', 'Masuk. Club membaca catatan Budi di bank, dan angkanya masih 2.', { pintu: 'join()', masuk: true });
  } else {
    percobaan('Club: join()', 'syarat', 'Ditolak, "save 2 HYPE first". Catatan Budi sudah 0.', { pintu: 'join()', masuk: false, alasan: 'save 2 HYPE first' });
  }
  catat('r-transfer', 'Kembali di receive(). Percobaan 3: transfer() 2 HYPE catatan ke rekan Budi.');

  if (versi === 'satu') {
    k.catatan.budi -= 2;
    k.catatan.rekan += 2;
    percobaan('Bank: transfer()', 'pindah', 'Masuk. transfer() tidak memeriksa kunci, jadi catatan 2 pindah ke rekan padahal HYPE-nya sudah di tangan Budi.', { pintu: 'transfer()', masuk: true });
  } else {
    percobaan('Bank: transfer()', 'cek-kunci', 'Ditolak, "locked". transfer() memakai kunci yang sama.', terkunci('transfer()'));
  }

  tumpukan.pop();
  if (versi === 'catat') {
    catat('cek-ok', 'receive() selesai. withdrawAll() lanjut. Catatannya sudah diurus sebelum kirim.');
  } else {
    k.catatan.budi = 0;
    catat('nol', 'receive() selesai. withdrawAll() lanjut, dan baru sekarang menolkan catatan Budi.');
  }
  tumpukan.pop();
  k.kunci = false;
  catat('lepas', {
    satu: 'withdrawAll() selesai dan kunci mati. Catatan rekan 2. Berikutnya rekan itu menarik.',
    dua: 'Selesai. Bank aman, tetapi Club menerima anggota yang sudah menarik semua uangnya.',
    catat: 'Selesai. Semua benar: ketiga percobaan ditolak, dan isi bank sama dengan catatan.',
  }[versi]);

  if (versi === 'satu') {
    tumpukan.splice(0, 1, 'Rekan: withdrawAll()');
    k.bank -= 2;
    k.catatan.rekan = 0;
    catat('nol', 'Rekan menarik catatan 2. Bank tersisa 2 HYPE, padahal catatan Ani 4.');
  }
  return hasil;
}

export interface Baris {
  /** Sama dengan Langkah.baris. */
  id?: string;
  teks: string;
}
const b = (teks: string, id?: string): Baris => ({ teks, id });

/** Potongan CallStack.sol. Isi fungsi pembantu ditaruh langsung di fungsi pemanggilnya. */
export function kode(versi: Versi): [string, Baris[]][] {
  const kunci = versi === 'tanpa' ? '' : ' nonReentrant';
  const kirim = b('    (bool ok,) = msg.sender.call{value: amount}("");', 'kirim');
  const cekOk = b('    require(ok, "HYPE transfer failed");', 'cek-ok');
  const nol = b('    balanceOf[msg.sender] = 0;', 'nol');
  const bank: Baris[] = [
    ...(versi === 'tanpa' ? [] : [
      b('modifier nonReentrant() {'),
      b('    require(!locked, "locked");', 'cek-kunci'),
      b('    locked = true;', 'kunci'),
      b('    _;'),
      b('    locked = false;', 'lepas'),
      b('}'),
    ]),
    b(`function withdrawAll() external override${kunci} {`),
    b('    uint256 amount = balanceOf[msg.sender];'),
    b('    require(amount > 0, "nothing to withdraw");', 'cek'),
    ...(versi === 'catat' ? [nol, kirim, cekOk] : [kirim, cekOk, nol]),
    b('}'),
    ...(versi === 'tanpa' ? [] : [
      b(`function transfer(address to, uint256 amount) external override${versi === 'satu' ? '' : kunci} {`),
      b('    balanceOf[msg.sender] -= amount;'),
      b('    balanceOf[to] += amount;', 'pindah'),
      b('}'),
    ]),
  ];
  const start = [
    b('function start() external payable {'),
    b('    bank.deposit{value: msg.value}();'),
    b('    bank.withdrawAll();', 'mulai'),
    b('}'),
  ];
  if (versi === 'tanpa') {
    return [
      ['Bank tanpa kunci', bank],
      ['Kontrak Budi', [...start,
        b('receive() external payable {'),
        b('    if (address(bank).balance >= msg.value) bank.withdrawAll();', 'lagi'),
        b('}'),
      ]],
    ];
  }
  const coba = (panggil: string, i: number, id: string) => [
    b(`    try ${panggil} {`, id),
    b(`        opened[${i}] = true;`),
    b('    } catch {}'),
  ];
  return [
    ['Bank', bank],
    ['Club', [
      b('function join() external {'),
      b('    require(bank.balanceOf(msg.sender) >= 2 ether, "save 2 HYPE first");', 'syarat'),
      b('    isMember[msg.sender] = true;', 'anggota'),
      b('}'),
    ]],
    ['Kontrak Budi', [...start,
      b('receive() external payable {'),
      ...coba('bank.withdrawAll()', 0, 'r-withdraw'),
      ...coba('club.join()', 2, 'r-join'),
      ...coba('bank.transfer(partner, msg.value)', 1, 'r-transfer'),
      b('}'),
    ]],
  ];
}
