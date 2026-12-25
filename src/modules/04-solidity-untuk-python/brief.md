# Brief: Solidity untuk orang Python

Semua kode Solidity di bawah di-compile dengan solc 0.8.39 (target Cancun) tanpa error, dan kontraknya dijalankan di `src/mesin/`. Cuplikan yang sengaja salah disertai pesan compiler aslinya.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Membaca kontrak kecil dan menunjuk mana yang tersimpan permanen, mana yang hilang setelah fungsi selesai.
2. Menulis kontrak pencatat dengan mapping, struct, array, dan constructor.
3. Memakai `msg.sender` sebagai identitas, dan modifier untuk membatasi akses.
4. Menolak masukan yang salah dengan custom error, serta menjelaskan apa yang dibatalkan oleh revert.
5. Menghitung pecahan tanpa float.
6. Menyebutkan di mana kebiasaan Python menyesatkan: `dict`, class, exception, referensi objek, dan `float`.

Hasil nyatanya `HypeJar` v1. Kontrak ini hanya mencatat angka. Tidak ada HYPE yang berpindah sampai modul 5.

## Fakta

| Fakta | Sumber | Dicek |
|---|---|---|
| Constructor dijalankan sekali saat kontrak dibuat. Kode constructor tidak ikut disimpan di chain | https://docs.soliditylang.org/en/v0.8.28/contracts.html#creating-contracts | 2026-12-25 |
| Variabel yang dideklarasikan selalu punya nilai awal nol menurut tipenya: 0, `false`, atau string kosong | https://docs.soliditylang.org/en/v0.8.28/control-structures.html#scoping-and-declarations | 2026-12-25 |
| Sejak 0.8.0, operasi aritmetika yang meluap di-revert, kecuali di dalam blok `unchecked` | https://docs.soliditylang.org/en/v0.8.28/control-structures.html#checked-or-unchecked-arithmetic | 2026-12-25 |
| Konversi eksplisit ke integer yang lebih kecil memotong bit atas tanpa revert. Terukur di simulator: `uint8(x)` dengan `x = 300` menjadi 44 | https://docs.soliditylang.org/en/v0.8.28/types.html#conversions-between-elementary-types | 2026-12-25 |
| Pembagian integer dibulatkan ke arah nol. `int256(-5) / int256(2)` hasilnya -2, sedangkan `-5 // 2` di Python hasilnya -3 | https://docs.soliditylang.org/en/v0.8.28/types.html#division | 2026-12-25 |
| Pembagian dua literal menghasilkan pecahan presisi penuh, jadi `5 / 2 * 2` bernilai 5. Dengan variabel `uint256 x = 5`, `x / 2 * 2` bernilai 4 | https://docs.soliditylang.org/en/v0.8.28/types.html#rational-and-integer-literals | 2026-12-25 |
| Bilangan fixed point belum didukung penuh: bisa dideklarasikan, tidak bisa diisi | https://docs.soliditylang.org/en/v0.8.28/types.html#fixed-point-numbers | 2026-12-25 |
| `address` menyimpan nilai 20 byte | https://docs.soliditylang.org/en/v0.8.28/types.html#address | 2026-12-25 |
| `string` tidak punya `length` atau akses indeks. Dua string dibandingkan lewat hash `keccak256` | https://docs.soliditylang.org/en/v0.8.28/types.html#bytes-and-string-as-arrays | 2026-12-25 |
| Mapping berperilaku seolah semua kunci ada dan bernilai nol. Kuncinya tidak disimpan, sehingga tidak ada panjang | https://docs.soliditylang.org/en/v0.8.28/types.html#mapping-types | 2026-12-25 |
| Mapping tidak bisa diiterasi. Kalau perlu, buat struktur data tambahan | https://docs.soliditylang.org/en/v0.8.28/types.html#iterable-mappings | 2026-12-25 |
| Menyalin dari storage ke memory selalu membuat salinan. Variabel lokal `storage` hanya menunjuk data aslinya | https://docs.soliditylang.org/en/v0.8.28/types.html#data-location-and-assignment-behavior | 2026-12-25 |
| Storage bertahan antar transaksi. Memory baru dan kosong untuk setiap message call | https://docs.soliditylang.org/en/v0.8.28/introduction-to-smart-contracts.html#storage-transient-storage-memory-and-the-stack | 2026-12-25 |
| `private` dan `internal` hanya membatasi kontrak lain. Isinya tetap terlihat dari luar blockchain | https://docs.soliditylang.org/en/v0.8.28/contracts.html#visibility-and-getters | 2026-12-25 |
| Visibility bawaan variabel state adalah `internal`. Untuk fungsi tidak ada nilai bawaan, dan compiler menolak fungsi tanpa visibility | https://docs.soliditylang.org/en/v0.8.28/contracts.html#visibility-and-getters | 2026-12-25 |
| Variabel state `public` mendapat fungsi getter otomatis, bukan setter. Getter array mengambil satu elemen per panggilan | https://docs.soliditylang.org/en/v0.8.28/contracts.html#getter-functions | 2026-12-25 |
| `view` berjanji tidak mengubah state. `pure` juga berjanji tidak membacanya, termasuk `msg.sender` | https://docs.soliditylang.org/en/v0.8.28/contracts.html#state-mutability | 2026-12-25 |
| `_;` di modifier adalah tempat isi fungsi disisipkan. Modifier tanpa `_` ditolak compiler 0.8.39 | https://docs.soliditylang.org/en/v0.8.28/contracts.html#function-modifiers | 2026-12-25 |
| `msg.sender` adalah pengirim panggilan saat ini dan bisa berubah di setiap panggilan external. `tx.origin` adalah pengirim transaksi | https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html#block-and-transaction-properties | 2026-12-25 |
| Exception membatalkan semua perubahan state di panggilan itu dan semua sub-panggilannya, lalu naik ke pemanggil kecuali ditangkap `try/catch` | https://docs.soliditylang.org/en/v0.8.28/control-structures.html#error-handling-assert-require-revert-and-exceptions | 2026-12-25 |
| Kode Panic: 0x11 untuk overflow, 0x12 untuk pembagian nol, 0x32 untuk indeks array di luar batas | https://docs.soliditylang.org/en/v0.8.28/control-structures.html#panic-via-assert-and-error-via-require | 2026-12-25 |
| Getter otomatis array `public` yang diberi indeks di luar batas revert tanpa data, bukan Panic 0x32. Terukur dengan solc 0.8.39. Docs hanya menjelaskan kasus akses array biasa | https://docs.soliditylang.org/en/v0.8.28/control-structures.html#panic-via-assert-and-error-via-require | 2026-12-25 |
| Custom error dipakai lewat `revert` atau argumen kedua `require`. Isinya selector 4 byte ditambah argumen | https://docs.soliditylang.org/en/v0.8.28/contracts.html#custom-errors | 2026-12-25 |
| Gas yang sudah terpakai tidak dikembalikan saat transaksi revert | https://docs.soliditylang.org/en/v0.8.28/introduction-to-smart-contracts.html#gas | 2026-12-25 |
| `eth_call` menjalankan panggilan tanpa membuat transaksi. Ini cara biasa membaca fungsi `view` | https://ethereum.org/developers/docs/apis/json-rpc/ | 2026-12-25 |
| `1 ether` di Solidity hanyalah angka 1e18 | https://docs.soliditylang.org/en/v0.8.28/units-and-global-variables.html#ether-units | 2026-12-25 |
| HYPE di HyperEVM punya 18 desimal dan merupakan token gas native, jadi `1 ether` di kode kita berarti 1 HYPE | https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm | 2026-12-25 |
| HyperEVM mainnet punya chain ID 999. Docs dan RPC sama (`eth_chainId` menjawab `0x3e7`) | https://rpc.hyperliquid.xyz/evm | 2026-12-25 |
| Mapping di slot `p` menyimpan nilai kunci `k` di `keccak256(h(k) . p)` | https://docs.soliditylang.org/en/v0.8.28/internals/layout_in_storage.html#mappings-and-dynamic-arrays | 2026-12-25 |
| Penamaan: kontrak, struct, dan error memakai CapWords; fungsi dan variabel mixedCase; konstanta huruf besar; `_awalan` disarankan untuk yang bukan external | https://docs.soliditylang.org/en/v0.8.28/style-guide.html#naming-conventions | 2026-12-25 |
| Vault ERC-4626 harus memakai aset berupa token ERC-20. Memengaruhi rancangan modul 6 | https://eips.ethereum.org/EIPS/eip-4626 | 2026-12-25 |

## Alur pelajaran

Setiap bagian memakai pola tebak dulu, baru jalankan.

| Bagian | Isi | Interaksi |
|---|---|---|
| 1. Kontrak bukan sekadar class | Struktur kontrak, state, constructor, `msg.sender`, tipe dasar. `PapanPoin` versi Python dan Solidity berdampingan | Penjelajah A, langkah 1-4 |
| 2. Baca, tulis, sembunyikan | Variabel lokal, `view`, `pure`, visibility, getter, `private` | Penjelajah A, langkah 5-7, lalu **lab 1** |
| 3. Gagal berarti batal semua | Revert, `require`, custom error, modifier, overflow | Penjelajah A di-deploy ulang, langkah 8-12, lalu **lab 2** |
| 4. Menyusun data | Struct, array, storage dan memory, berhitung tanpa float | Penjelajah B, lalu **lab 3** |
| 5. Serang celenganmu | Serangan ke v1, pertanyaan wawancara | Penjelajah dengan solusi lab 1 |

### Perbandingan dengan Python, dan batasnya

| Python | Solidity | Di mana menyesatkan |
|---|---|---|
| `class` | `contract` | Instance Python hilang saat proses berhenti. Kontrak punya alamat, state-nya menetap, dan siapa pun bisa memanggil fungsi external-nya. Atribut tidak bisa ditambah saat berjalan |
| `__init__` | `constructor` | Hanya berjalan sekali saat deploy |
| `self.x = 1` | `x = 1` | Tanpa `self`. Menulis tipe di depannya (`uint256 x = 1`) membuat variabel lokal baru yang menutupi state |
| `defaultdict(int)` | `mapping(... => uint256)` | Tidak ada `len`, `in`, `keys`, atau iterasi. Membaca `defaultdict` ikut membuat kunci baru, membaca mapping tidak menulis apa pun |
| `KeyError` | tidak ada | Kunci yang belum ada terbaca 0. "Saldo 0" dan "belum pernah ada" perlu dibedakan dengan penanda sendiri |
| `raise` | `revert` | Perubahan sebelum `raise` tetap ada. Perubahan state sebelum `revert` dibatalkan. Gas yang terpakai tetap hangus |
| `@decorator` | `modifier` | Modifier menyisipkan kode di sekitar `_;`. Modifier bisa diberi argumen, tetapi tidak bisa membaca atau mengubah nilai kembali fungsi |
| `_nama` (kesepakatan) | `private`, `internal` | Di Solidity compiler menegakkannya terhadap kontrak lain, tetapi datanya tetap publik |
| `c = d[k]; c.saldo += 1` | `Celengan storage c = d[k];` | Dengan `memory`, `c` adalah salinan dan perubahannya hilang |
| `int` tanpa batas | `uint256` | Punya batas atas, dan `0 - 1` revert |
| `float`, `1 / 3` | tidak ada | Pakai satuan terkecil, dan kalikan sebelum membagi |
| `if saldo:` | `if (saldo > 0)` | Tidak ada truthiness. Kondisi harus `bool` |

### Pesan compiler untuk bagian "rusak"

| Kode | Pesan solc 0.8.39 |
|---|---|
| `uint256 x = 1.5;` | Type rational_const 3 / 2 is not implicitly convertible to expected type uint256 |
| `uint256 x = -1;` | Type int_const -1 is not implicitly convertible to expected type uint256 |
| `poin.length` pada mapping | Member "length" not found or not visible |
| `Trader t = trader[msg.sender];` | Data location must be "storage", "memory" or "calldata" for variable, but none was given |
| Menulis state di fungsi `view` | Function cannot be declared as view because this expression (potentially) modifies the state |
| `function f() {}` | No visibility specified. Did you intend to add "public"? |
| `if (x)` dengan `uint256 x` | Type uint256 is not implicitly convertible to expected type bool |

`1.5 ether` justru diterima, karena hasilnya bilangan bulat 1500000000000000000.

## HypeJar v1

Bentuk akhir setelah lab 3. Lulus seluruh rancangan tes di bawah.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Celengan yang mencatat angka per penabung. Belum memindahkan HYPE sungguhan.
contract HypeJar {
    struct Celengan {
        uint256 saldo;
        uint256 target;
        bool terdaftar;
    }

    uint256 public constant BPS = 10_000;

    string public nama;
    address public pemilik;
    bool public dijeda;
    uint256 public totalSimpanan;
    mapping(address penabung => Celengan) private _celengan;
    address[] public daftarPenabung;

    error BukanPemilik(address pemanggil);
    error SedangDijeda();
    error JumlahNol();
    error SaldoKurang(uint256 tersedia, uint256 diminta);

    modifier hanyaPemilik() {
        if (msg.sender != pemilik) revert BukanPemilik(msg.sender);
        _;
    }

    constructor(string memory nama_) {
        nama = nama_;
        pemilik = msg.sender;
    }

    /// Mencatat setoran atas nama pemanggil. Satuan: wei, 1 HYPE = 1 ether = 1e18 wei.
    function setor(uint256 jumlah) external {
        _catatSetoran(msg.sender, jumlah);
    }

    /// Mencatat penarikan atas nama pemanggil. Tetap bisa dipakai saat setoran dijeda.
    function tarik(uint256 jumlah) external {
        _catatPenarikan(msg.sender, jumlah);
    }

    /// Mengatur target tabungan pemanggil. Target 0 berarti tanpa target.
    function aturTarget(uint256 target) external {
        _celengan[msg.sender].target = target;
    }

    /// Menjeda atau membuka setoran baru.
    function aturJeda(bool dijeda_) external hanyaPemilik {
        dijeda = dijeda_;
    }

    function saldoDari(address penabung) external view returns (uint256) {
        return _celengan[penabung].saldo;
    }

    function targetDari(address penabung) external view returns (uint256) {
        return _celengan[penabung].target;
    }

    /// Progres dalam basis poin: 10_000 = 100%. Bisa lebih dari 10_000. Tanpa target hasilnya 0.
    function progresBps(address penabung) external view returns (uint256) {
        Celengan storage c = _celengan[penabung];
        return _bps(c.saldo, c.target);
    }

    function jumlahPenabung() external view returns (uint256) {
        return daftarPenabung.length;
    }

    function _catatSetoran(address penabung, uint256 jumlah) internal {
        if (dijeda) revert SedangDijeda();
        if (jumlah == 0) revert JumlahNol();
        Celengan storage c = _celengan[penabung];
        if (!c.terdaftar) {
            c.terdaftar = true;
            daftarPenabung.push(penabung);
        }
        c.saldo += jumlah;
        totalSimpanan += jumlah;
    }

    function _catatPenarikan(address penabung, uint256 jumlah) internal {
        if (jumlah == 0) revert JumlahNol();
        Celengan storage c = _celengan[penabung];
        uint256 tersedia = c.saldo;
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        c.saldo = tersedia - jumlah;
        totalSimpanan -= jumlah;
    }

    function _bps(uint256 bagian, uint256 keseluruhan) internal pure returns (uint256) {
        if (keseluruhan == 0) return 0;
        return bagian * BPS / keseluruhan;
    }
}
```

### Kenapa bentuknya begini

- **`setor` dan `tarik` hanya pembungkus.** Aturan ada di `_catatSetoran` dan `_catatPenarikan`, sehingga sumber jumlahnya bisa diganti tanpa menyentuh aturan. Sekaligus alasan nyata untuk mengajarkan `internal`.
- **Struct tidak diekspos.** Mapping `private`, dibaca lewat `saldoDari` dan `targetDari`. Isi struct boleh berubah tanpa mengubah cara kontrak lain memanggil.
- **`tarik` tidak ikut dijeda.** Pemilik tidak boleh bisa mengunci simpanan orang.
- **`tarik` mencatat dulu.** Di modul 5, pengiriman HYPE cukup ditambahkan sesudahnya. Urutan itu juga yang benar untuk modul 9.
- **`pemilik` sengaja bukan `immutable`**, supaya terlihat di storage. `immutable` dibahas di modul 7.

### Yang berubah di modul 5 dan 6

| Bagian | Modul 5 (HYPE sungguhan) | Modul 6 (share) |
|---|---|---|
| `setor(uint256)` | Menjadi `setor() external payable`, memakai `msg.value`. `receive()` memanggil fungsi internal yang sama | Diganti `deposit(assets, receiver)` milik ERC-4626 |
| `tarik(uint256)` | Tanda tangan tetap. Tambah `call` setelah pencatatan | Bisa diteruskan ke `withdraw` |
| `saldoDari(address)` | Tetap | Tetap, tetapi dihitung dari share |
| `totalSimpanan()` | Tetap. Saldo HYPE kontrak bisa berbeda dari catatan ini | Getter otomatis bisa diganti fungsi bernama sama |
| `aturTarget`, `progresBps`, `aturJeda` | Tetap | Tetap |
| `daftarPenabung` | Tetap | Sebaiknya dihapus. Share bisa dikirim ke orang yang tidak pernah menyetor, jadi daftarnya tidak lagi lengkap |

`setor` adalah satu-satunya perubahan tanda tangan di modul 5 dan tidak bisa dihindari: di v1 jumlahnya diketik, di v2 jumlahnya dikirim. Sketsa v2 sudah dijalankan. Selain dua pembungkus itu, tambahannya hanya `receive()` dan satu error. Setor 5 HYPE lalu tarik 2 HYPE menyisakan 3 HYPE di kontrak.

Catatan untuk modul 5: solc 0.8.39 memberi peringatan bahwa `transfer` deprecated. Pakai `call`.

## Lab

Aturan untuk ketiganya:

- Kode awal berdiri sendiri. Lab 2 dan 3 dimulai dari hasil lab sebelumnya yang sudah benar, bukan dari kode pelajar.
- Semua fungsi yang dipanggil tes sudah ada di kode awal, sehingga kegagalan muncul sebagai tes gagal, bukan error compile di `Tes.sol`.
- Tes membandingkan error lewat `abi.encodeWithSignature("SaldoKurang(uint256,uint256)", ...)`, bukan `HypeJar.SaldoKurang.selector`. Dengan cara itu, error yang belum dideklarasikan pelajar tidak merusak compile.
- Di setiap tes, pen-deploy `HypeJar` adalah kontrak tes, jadi kontrak tes adalah pemiliknya.
- Pengguna lain dibuat dengan kontrak pembantu. Isinya ditambah sesuai lab:

```solidity
import {HypeJar} from "./Lab.sol";

/// Pengguna lain: di dalam HypeJar, msg.sender adalah alamat kontrak ini.
contract Penabung {
    HypeJar private _jar;

    constructor(HypeJar jar) {
        _jar = jar;
    }

    function setor(uint256 jumlah) external {
        _jar.setor(jumlah);
    }

    function tarik(uint256 jumlah) external {
        _jar.tarik(jumlah);
    }
}
```

### Lab 1: `lab/1-catat-setoran/`

Tugas: menerjemahkan celengan Python ke Solidity. Mulai dari kode awal ini:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Celengan yang mencatat angka per penabung. Belum memindahkan HYPE sungguhan.
contract HypeJar {
    string public nama;
    address public pemilik;
    uint256 public totalSimpanan;
    mapping(address penabung => uint256 saldo) private _saldo;

    constructor(string memory nama_) {
        // TODO 1: simpan nama_ ke nama, dan catat pen-deploy sebagai pemilik.
    }

    /// Mencatat setoran atas nama pemanggil. Satuan: wei, 1 HYPE = 1 ether = 1e18 wei.
    function setor(uint256 jumlah) external {
        // TODO 2: tambah saldo pemanggil dan totalSimpanan.
    }

    function saldoDari(address penabung) external view returns (uint256) {
        // TODO 3: kembalikan saldo milik `penabung`, bukan milik pemanggil.
        return 0;
    }
}
```

| Fungsi | Perilaku |
|---|---|
| `constructor(string nama_)` | Mengisi `nama`, dan `pemilik` dengan `msg.sender` |
| `setor(uint256 jumlah)` | Menambah saldo `msg.sender` dan `totalSimpanan` |
| `saldoDari(address)` | Mengembalikan saldo alamat yang diminta |

Tes yang diharapkan:

| Tes | Memeriksa |
|---|---|
| `testNamaTersimpan` | `nama()` sama dengan argumen constructor |
| `testPemilikAdalahPendeploy` | `pemilik()` adalah kontrak tes |
| `testPenabungBaruBersaldoNol` | Alamat baru terbaca 0. Sudah lulus sejak kode awal |
| `testSetoranKeduaMenambah` | 2 lalu 3 HYPE menjadi 5 HYPE |
| `testSaldoTerpisahPerPenabung` | Ani 2, Budi 7, kontrak tes 0 |
| `testTotalMenjumlahSemua` | 2 + 7 = 9 HYPE |

Kesalahan yang harus tertangkap (semuanya sudah dicoba dan tertangkap):

| File | Kesalahan |
|---|---|
| `salah-timpa-saldo` | `=` dipakai, bukan `+=` |
| `salah-variabel-lokal` | Saldo disalin ke variabel lokal, lalu salinannya yang ditambah |
| `salah-state-tertutup-lokal` | `address pemilik = msg.sender;` di constructor membuat variabel baru |
| `salah-abaikan-argumen` | `saldoDari` membaca `msg.sender`, bukan argumennya |
| `salah-lupa-total` | `totalSimpanan` tidak ikut berubah |
| `salah-tx-origin` | `pemilik = tx.origin` |

### Lab 2: `lab/2-tolak-dengan-benar/`

Kode awal: lab 1 yang benar, dirapikan dengan `_catatSetoran` internal, ditambah kerangka `tarik`, `aturJeda`, dan modifier yang belum memeriksa apa pun. `BukanPemilik` dan `JumlahNol` sudah dideklarasikan sebagai contoh. Pelajar mendeklarasikan `SedangDijeda` dan `SaldoKurang` sendiri. Saldo masih `mapping(address => uint256) _saldo`.

| Fungsi | Perilaku |
|---|---|
| `setor` | Revert `SedangDijeda()` saat dijeda, lalu `JumlahNol()` untuk 0 |
| `tarik(uint256 jumlah)` | Revert `JumlahNol()` untuk 0, `SaldoKurang(tersedia, diminta)` kalau kurang. Tetap berjalan saat dijeda |
| `aturJeda(bool)` | Hanya pemilik. Selain itu `BukanPemilik(msg.sender)` |

Persiapan tes: Ani menyetor 5 HYPE, Budi 7 HYPE.

| Tes | Memeriksa |
|---|---|
| `testTarikMengurangiSaldoDanTotal` | Ani menarik 2: Ani 3, Budi tetap 7, total 10 |
| `testTarikSeluruhSaldo` | Ani menarik tepat 5 dan berhasil |
| `testTarikMelebihiSaldoDitolak` | Menarik 8 revert persis `SaldoKurang(5e18, 8e18)`. Saldo tetap 5, total tetap 12 |
| `testJumlahNolDitolak` | `setor(0)` dan `tarik(0)` revert `JumlahNol()` |
| `testHanyaPemilikBisaMenjeda` | Budi ditolak dengan alamatnya sendiri di dalam error |
| `testJedaMenahanSetoranSaja` | Setor ditolak, tarik berhasil, lalu setor berjalan lagi setelah dibuka |
| `testAngkaMeluapDitolak` | Ani menyetor `type(uint256).max` dan ditolak. Sudah lulus sejak kode awal, menjaga dari `unchecked` |

| File | Kesalahan |
|---|---|
| `salah-andalkan-panic` | Tidak memeriksa saldo. Tetap revert karena underflow, tetapi pemanggil menerima Panic yang tidak menjelaskan |
| `salah-gagal-diam-diam` | `return` saat saldo kurang, sehingga transaksi tampak berhasil |
| `salah-batas-salah` | `>=` dipakai, sehingga seluruh saldo tidak bisa ditarik |
| `salah-argumen-tertukar` | `SaldoKurang(diminta, tersedia)` |
| `salah-lupa-total` | Total tidak berkurang saat menarik |
| `salah-tanpa-modifier` | `aturJeda` bisa dipanggil siapa saja |
| `salah-jeda-mengunci-tarik` | Jeda juga menahan penarikan |
| `salah-unchecked` | Penjumlahan dibungkus `unchecked` |

Modifier tanpa `_;` tidak bisa menjadi file `salah-`, karena compiler menolaknya: `Modifier body does not contain '_'`.

### Lab 3: `lab/3-struct-dan-target/`

Kode awal: bentuk akhir v1 dengan struct dan `daftarPenabung` sudah dideklarasikan, dan saldo sudah dipindah ke struct. Bagian yang dikosongkan: isi `aturTarget`, `targetDari`, `jumlahPenabung`, `_bps`, dan pendaftaran penabung di `_catatSetoran`. Minta pelajar memperhatikan bahwa `saldoDari` tetap sama dari luar walau penyimpanannya berubah.

| Fungsi | Perilaku |
|---|---|
| `aturTarget(uint256)` | Mengubah target pemanggil saja. Saldo tidak berubah. 0 berarti tanpa target |
| `progresBps(address)` | `saldo * 10_000 / target`, dibulatkan ke bawah, boleh melebihi 10_000. Tanpa target hasilnya 0 |
| `daftarPenabung(uint256)` | Getter otomatis, urut menurut setoran pertama |
| `jumlahPenabung()` | Panjang daftar. Setiap penabung tercatat satu kali |

| Tes | Memeriksa |
|---|---|
| `testTargetTersimpanPerPenabung` | Target Ani 3 HYPE tersimpan, target Budi tetap 0 |
| `testAturTargetTidakMengubahSaldo` | Saldo 1 HYPE tetap ada setelah target diatur |
| `testProgresDalamBps` | 1 dari 3 HYPE = 3333. Setelah menambah 5, 6 dari 3 HYPE = 20000 |
| `testTanpaTargetProgresNol` | Hasilnya 0, tidak revert |
| `testDaftarBerisiSetiapPenabungSekali` | Ani, Budi, Ani menghasilkan 2 penabung dengan urutan Ani, Budi |
| `testKembaliSetelahKosongTidakGanda` | Setor 1, tarik 1, setor 1 tetap 1 penabung |
| `testAturTargetTidakMendaftarkan` | Target saja tidak mendaftarkan. Setoran pertama sesudahnya mendaftarkan |
| `testAturanLamaTetapBerlaku` | Setor, tarik, dan penolakan dari lab 2 masih benar |

| File | Kesalahan |
|---|---|
| `salah-target-memory` | `Celengan memory c = ...; c.target = target;` mengubah salinan. Paling penting di modul ini |
| `salah-timpa-struct` | `_celengan[msg.sender] = Celengan(0, target, true)` menghapus saldo |
| `salah-bagi-dulu` | `saldo / target * 10_000` menghasilkan 0 untuk 1 dari 3 |
| `salah-bagi-nol` | Panic 0x12 saat target 0 |
| `salah-daftar-ganda` | `push` di setiap setoran |
| `salah-saldo-nol-dianggap-baru` | Memakai `saldo == 0` sebagai tanda penabung baru |
| `salah-lupa-tandai` | `terdaftar` tidak pernah diisi `true` |

### Percobaan "rusak" setelah lab 3

Siapa pun bisa memanggil `setor(type(uint256).max - totalSimpanan)` karena v1 tidak meminta HYPE. Setelah itu setoran siapa pun, bahkan 1 wei, gagal karena `totalSimpanan` meluap. Setoran terbuka lagi kalau penyerang menarik semuanya. Sudah dijalankan dan hasilnya persis begitu. Pelajar diminta menemukan sendiri sebabnya. Jawabannya menjadi alasan modul 5: angka harus didukung aset.

## Visual

Satu komponen saja, yaitu penjelajah kontrak dari lead, dengan dua kontrak contoh di `contoh/`. Bagian 5 memakainya sekali lagi dengan solusi lab 1. Tidak ada visual tambahan: konsep tersulit, storage dan memory, sudah terlihat dari kontrak B.

Yang harus ditampilkan komponen:

- Pilihan akun: Ani (pen-deploy), Budi, dan Citra.
- Hasil: nilai kembali, atau nama error beserta argumennya.
- Storage sebelum dan sesudah, per variabel. Nilai yang berubah ditandai dengan teks, bukan hanya warna.
- Untuk mapping: satu baris per akun yang dikenal. Beri catatan bahwa baris itu ada karena halaman tahu alamatnya, bukan karena kontrak menyimpan daftar kunci.
- Label "baca" untuk `view` dan `pure`.

Tebakan ditaruh di pelajaran, lewat `Kuis` atau kalimat ajakan tepat sebelum langkahnya.

### Kontrak A: `PapanPoin`

Temanya berbeda dari celengan supaya jawaban lab tidak terbuka. Versi Python ditampilkan di sebelahnya:

```python
from collections import defaultdict

class PapanPoin:
    def __init__(self, pemanggil: str):
        self.pemilik = pemanggil
        self.total_poin = 0
        self.poin = defaultdict(int)

    def klaim(self, pemanggil: str, jumlah: int) -> None:
        self.poin[pemanggil] += jumlah
        self.total_poin += jumlah

    def klaim_lalu_gagal(self, pemanggil: str, jumlah: int) -> None:
        self.poin[pemanggil] += jumlah
        self.total_poin += jumlah
        raise RuntimeError("sengaja gagal")
```

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Papan poin untuk trader. Kontrak contoh, bukan sistem poin Hyperliquid.
contract PapanPoin {
    address public pemilik;
    uint8 public musim = 254;
    uint256 private _kodeRahasia;
    uint256 public totalPoin;
    mapping(address trader => uint256) public poin;

    error BukanPemilik(address pemanggil);
    error SengajaGagal(uint256 poinSementara);

    modifier hanyaPemilik() {
        if (msg.sender != pemilik) revert BukanPemilik(msg.sender);
        _;
    }

    constructor(uint256 kodeRahasia) {
        pemilik = msg.sender;
        _kodeRahasia = kodeRahasia;
    }

    function klaim(uint256 jumlah) external {
        poin[msg.sender] += jumlah;
        totalPoin += jumlah;
    }

    function klaimLaluGagal(uint256 jumlah) external {
        poin[msg.sender] += jumlah;
        totalPoin += jumlah;
        revert SengajaGagal(poin[msg.sender]);
    }

    function musimBerikutnya() external hanyaPemilik {
        musim += 1;
    }

    function cobaTambah(uint256 jumlah) external view returns (uint256) {
        uint256 sementara = poin[msg.sender];
        sementara += jumlah;
        return sementara;
    }

    function hitungBonus(uint256 jumlah) external pure returns (uint256) {
        return jumlah * 5 / 2;
    }
}
```

Deploy sebagai Ani dengan `kodeRahasia = 777`. Letak storage: `pemilik` dan `musim` berbagi slot 0, `_kodeRahasia` slot 1, `totalPoin` slot 2, `poin` slot 3.

Hasil berikut berasal dari simulator dan bisa langsung dipakai sebagai tes komponen. Sebelum langkah 8 kontrak di-deploy ulang, supaya bagian 3 tidak bergantung pada langkah sebelumnya:

| # | Akun | Panggilan | Hasil | Storage sesudahnya | Pelajaran |
|---|---|---|---|---|---|
| 1 | Ani | `poin(Budi)` | 0 | Tidak berubah | Kunci yang belum ada terbaca 0, bukan `KeyError` |
| 2 | Ani | `klaim(10)` | berhasil | Ani 10, total 10 | State menetap |
| 3 | Budi | `klaim(4)` | berhasil | Ani 10, Budi 4, total 14 | `msg.sender` menentukan baris mana yang ditulis |
| 4 | Ani | `klaim(5)` | berhasil | Ani 15, Budi 4, total 19 | `+=` pada state |
| 5 | Ani | `cobaTambah(100)` | 115 | Tidak berubah | Variabel lokal hilang |
| 6 | Ani | `hitungBonus(3)` | 7 | Tidak berubah | 3 × 2,5 = 7,5 dibulatkan ke bawah |
| 7 | - | Lihat baris `_kodeRahasia` | 777 | Tidak berubah | `private` tidak berarti rahasia |
| 8 | Ani | `klaim(15)` | berhasil | Ani 15, total 15 | Persiapan |
| 9 | Ani | `klaimLaluGagal(100)` | `SengajaGagal(115)` | Ani 15, total 15 | Di dalam fungsi nilainya sempat 115, lalu semua dibatalkan. Kode Python di atas menyisakan 115 |
| 10 | Budi | `musimBerikutnya()` | `BukanPemilik(Budi)` | `musim` 254 | Modifier menolak |
| 11 | Ani | `musimBerikutnya()` | berhasil | `musim` 255 | Pemilik lolos |
| 12 | Ani | `musimBerikutnya()` | angka meluap | `musim` 255 | `uint8` penuh, jadi revert dan tidak kembali ke 0 |

Kontrol tambahan untuk komponen: nilai Ani ada di slot `0x3d5f08ca17424ce91ef6d6c19014cf2cfe6d08bfab17bdcb25acf796e78396c7`, dengan Ani = `AKUN` (`0x00000000000000000000000000000000000a11ce`). Untuk Budi = `0x0000000000000000000000000000000000000b0d`, slotnya `0xe089e19ac71b0f4c44d816fbee2c0affdfa55b80ab2923b447f44b82fc16cf11`. Hash ini cukup untuk tes. Jangan ditampilkan sebagai materi, karena letak storage dibahas di modul 7.

### Kontrak B: `SalinanAtauAsli`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Dua fungsi yang tampak sama. Hanya satu yang benar-benar menyimpan.
contract SalinanAtauAsli {
    struct Trader {
        uint256 poin;
        bool aktif;
    }

    mapping(address => Trader) public trader;
    address[] public daftar;

    function lewatMemory(uint256 jumlah) external {
        Trader memory t = trader[msg.sender];
        t.poin += jumlah;
        t.aktif = true;
    }

    function lewatStorage(uint256 jumlah) external {
        Trader storage t = trader[msg.sender];
        t.poin += jumlah;
        t.aktif = true;
    }

    function masukDaftar() external {
        daftar.push(msg.sender);
    }
}
```

| # | Akun | Panggilan | Hasil | Storage sesudahnya | Pelajaran |
|---|---|---|---|---|---|
| 1 | Ani | `lewatMemory(10)` | berhasil | Kosong | Berhasil tanpa error, tetapi yang berubah hanya salinan |
| 2 | Ani | `lewatStorage(10)` | berhasil | Ani: poin 10, aktif | `storage` menunjuk data asli, seperti referensi objek di Python |
| 3 | Ani | `masukDaftar()` dua kali | berhasil | `daftar` berisi Ani dua kali | Array tidak mencegah isi ganda |
| 4 | Ani | `daftar(2)` | revert tanpa pesan | Tidak berubah | Indeks di luar batas gagal, tidak terbaca 0 seperti mapping |

Compiler memberi peringatan untuk `lewatMemory`: `Function state mutability can be restricted to view`. Kutip di pelajaran, karena itu petunjuk nyata bahwa fungsi tersebut tidak mengubah apa pun.

### Penyederhanaan yang ditulis di dekat komponen

- Semua berjalan di browser. Tidak ada wallet, tanda tangan, antrean blok, atau biaya gas yang dipotong.
- Setiap panggilan langsung selesai. Di jaringan asli, transaksi menunggu masuk blok.
- Transaksi yang gagal di sini terasa gratis. Di jaringan asli, gas yang sudah terpakai tetap dibayar.
- Fungsi baca dijalankan di EVM yang sama. Di jaringan asli, halaman web memakai `eth_call`.

## Kuis

Di pelajaran, kuis disebar di dekat materinya dan sebagian dipakai sebagai tebakan. Kalimatnya disesuaikan dengan kontrak contoh.

**1. `mapping(address => uint256) public poin;` Apa hasil `poin(alamat)` untuk alamat yang belum pernah muncul?**

- A. Revert, seperti `KeyError`. *Salah: itu perilaku `dict`. Mapping tidak tahu kunci mana yang pernah diisi.*
- B. 0. **Benar: setiap kunci dianggap ada dan bernilai nol menurut tipenya.**
- C. `null`. *Salah: Solidity tidak punya `null`. Setiap tipe punya nilai nol.*
- D. Compiler menolak. *Salah: alamatnya baru diketahui saat berjalan.*

**2. Ani memanggil kontrak `Perantara`, lalu `Perantara` memanggil `jar.setor(5)`. Saldo siapa yang bertambah?**

- A. Ani. *Salah: Ani adalah `tx.origin`. Kontrak kita memakai `msg.sender`.*
- B. Pemilik `HypeJar`. *Salah: `pemilik` hanya dipakai oleh modifier.*
- C. `HypeJar`. *Salah: `HypeJar` adalah yang dipanggil, bukan pemanggil.*
- D. `Perantara`. **Benar: `msg.sender` adalah pemanggil langsung.**

**3. Poin Ani 15. Sebuah fungsi menambah 100, lalu menjalankan `revert`. Berapa poin Ani sesudahnya?**

- A. 115. *Salah: itu yang terjadi di Python setelah `raise`.*
- B. 0. *Salah: revert mengembalikan ke keadaan sebelum panggilan, bukan ke nilai awal tipe.*
- C. 15. **Benar: semua perubahan state dalam panggilan itu dibatalkan. Gas yang sudah terpakai tidak kembali.**
- D. Tergantung apakah penambahannya ditulis sebelum `revert`. *Salah: urutannya tidak berpengaruh.*

**4. `Celengan memory c = _celengan[msg.sender]; c.target = 5;` Apa akibatnya?**

- A. Target tidak berubah dan tidak ada error. **Benar: `c` adalah salinan yang hilang setelah fungsi selesai.**
- B. Target menjadi 5. *Salah: itu berlaku untuk `storage`, atau untuk objek di Python.*
- C. Transaksi revert. *Salah: mengubah memory itu sah, jadi kesalahannya tidak terlihat.*
- D. Compiler menolak. *Salah: paling jauh muncul peringatan bahwa fungsinya bisa dijadikan `view`.*

**5. Kamu menyimpan kode undian di `uint256 private kode;`. Siapa yang bisa membacanya?**

- A. Hanya pemilik kontrak. *Salah: `private` tidak mengenal pemilik.*
- B. Hanya kontrak itu sendiri. *Salah: benar untuk kode kontrak lain, tetapi storage bisa dibaca dari luar chain.*
- C. Siapa pun. **Benar: `private` membatasi kontrak lain, bukan orang yang membaca data chain.**
- D. Kontrak turunannya. *Salah: itu `internal`.*

**6. Saldo 1 HYPE, target 3 HYPE, keduanya variabel `uint256`. Berapa hasil `saldo / target * 10_000`?**

- A. 3333. *Salah: itu hasil kalau perkaliannya dilakukan dulu.*
- B. 0. **Benar: 1 / 3 dibulatkan menjadi 0, lalu 0 × 10.000 tetap 0.**
- C. 3333,33. *Salah: tidak ada pecahan di `uint256`.*
- D. Revert. *Salah: yang revert adalah pembagian dengan nol. Pembulatan terjadi tanpa error.*

**7. `uint8 musim = 255;` lalu `musim += 1;` di Solidity 0.8.39, tanpa `unchecked`. Apa yang terjadi?**

- A. `musim` menjadi 0. *Salah: itu perilaku sebelum 0.8.0, atau di dalam `unchecked`.*
- B. `musim` menjadi 256. *Salah: batas `uint8` adalah 255, tidak melebar seperti `int` di Python.*
- C. `musim` tetap 255 dan transaksi berhasil. *Salah: nilainya memang tetap, tetapi transaksinya gagal.*
- D. Transaksi revert dengan Panic 0x11. **Benar.**

## Pertanyaan wawancara

**1. Kenapa mapping tidak bisa diiterasi, dan apa yang kamu lakukan kalau perlu daftar semua pengguna?**

Jawaban kuat menyebut: kunci tidak disimpan, hanya hash-nya yang dipakai mencari letak nilai. Pilihannya array pendamping dengan penanda "sudah terdaftar", atau event yang dibaca dari luar chain. Nilai tambah: total dicatat berjalan, bukan dihitung dengan loop, karena biaya loop tumbuh bersama jumlah pengguna sampai suatu saat melewati batas gas.

**2. Apa beda `require` dengan string, custom error, dan Panic? Kapan fungsi sebaiknya revert, bukan mengembalikan `false`?**

Jawaban kuat menyebut: `require` dengan string menghasilkan `Error(string)`. Custom error membawa selector dan argumen yang bisa dibaca program. Panic menandakan bug seperti overflow, bukan masukan pengguna yang salah. Revert membatalkan semua perubahan, sedangkan `false` bisa diabaikan pemanggil dan membuat kegagalan tampak berhasil.

**3. Review `HypeJar` v1. Apa masalah terbesarnya, dan bagaimana kamu membuktikannya?**

Jawaban kuat menyebut: angka tidak didukung aset, sehingga siapa pun bisa mencatat angka sampai total mencapai `type(uint256).max` dan membuat setoran orang lain gagal karena total meluap. Buktinya berupa tes dengan dua pengguna. Perbaikannya memakai jumlah yang benar-benar dikirim. Nilai tambah: membahas wewenang pemilik, dan kenapa penarikan tidak ikut dijeda.
