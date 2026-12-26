# Brief: Isi perut EVM

Semua kode Solidity di bawah sudah di-compile dengan solc 0.8.39 (target Cancun) dan dijalankan di salinan `src/mesin/`. Salinan itu diberi satu perbaikan, yaitu `originalStorageCache` dikosongkan di akhir setiap transaksi (lihat "Permintaan ke lead" nomor 1). Semua angka gas di brief ini memakai perbaikan itu. Contoh Python sudah dijalankan di 3.12.

Draf lengkap (kode awal, solusi, tes, petunjuk, jawaban salah, jawaban benar alternatif, kontrak contoh, draf penelusur dan pelipat, laporan hasil):
`C:\Users\asus\AppData\Local\Temp\claude\s\539168599859\scratchpad\penulis-07-h5t2\`

Untuk menjalankan ulang ujian lab, masuk ke `kerja`, setel `LAB` ke nama folder lab, lalu jalankan `node node_modules/vitest/vitest.mjs run tes/10-lab.test.ts`. Hasilnya ditulis ke `laporan-lab-<nama>.txt`.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Menjelaskan apa yang dikirim ke kontrak saat sebuah fungsi dipanggil, dan bagaimana kontrak memilih fungsinya.
2. Mengikuti satu panggilan opcode demi opcode, dan menyebut apa yang ada di stack, memory, dan storage di setiap langkah penting.
3. Menghitung letak variabel, isi mapping, isi array dinamis, dan anggota struct di storage, lalu membacanya tanpa bantuan kontraknya.
4. Menjelaskan dari mana gas sebuah fungsi berasal, dan menurunkannya dengan perubahan yang diukur.
5. Menebak urutan `super` dan urutan slot pada warisan bercabang.
6. Menjelaskan `delegatecall`: kode milik siapa, storage milik siapa, `msg.sender` siapa.
7. Menulis proxy yang bisa di-upgrade, dan menemukan tabrakan storage sebelum upgrade dipasang.
8. Membaca blok `assembly` pendek di kode orang lain.

Hasil nyatanya: pembaca storage untuk kontrak yang semua variabelnya `private`, dan proxy kecil dengan slot ERC-1967 yang menyelamatkan data saat naik versi.

Di luar cakupan, dan ke mana ditunda:

| Topik | Modul |
|---|---|
| Fuzz, invariant, laporan gas Foundry (`forge snapshot`), `forge inspect storage-layout` | 8 |
| Reentrancy, serangan ke initializer dan proxy yang lebih luas, hak akses admin | 9 |
| Harga gas dan dua jenis blok HyperEVM, precompile, CoreWriter | 11 |
| Transient storage untuk mengunci fungsi | 9. Di sini satu kalimat saja |
| Menulis assembly untuk menghemat gas, Yul penuh, EOF | Tidak dibahas |
| Beacon proxy, diamond (ERC-2535), minimal proxy (ERC-1167) | Satu kalimat dengan tautan |

## Fakta

| Fakta | Sumber | Dicek |
|---|---|---|
| EVM adalah stack machine. Setiap isi stack 256 bit, paling banyak 1.024 isi, dan hanya 16 teratas yang bisa disalin atau ditukar | https://docs.soliditylang.org/en/v0.8.39/introduction-to-smart-contracts.html | 2026-12-26 |
| Selector adalah 4 byte pertama Keccak-256 dari tanda tangan fungsi, misalnya `tambah(uint256)` | https://docs.soliditylang.org/en/v0.8.39/abi-spec.html | 2026-12-26 |
| Argumen sesudah selector diisi sampai kelipatan 32 byte. Tipe dinamis ditulis sebagai offset, lalu panjang dan isinya di belakang | https://docs.soliditylang.org/en/v0.8.39/abi-spec.html | 2026-12-26 |
| `abi.encodePacked` tidak mengisi sampai 32 byte, jadi hasilnya berbeda dari `abi.encode` | https://docs.soliditylang.org/en/v0.8.39/abi-spec.html | 2026-12-26 |
| Memory `0x40` menyimpan penunjuk memory kosong, dan awalnya berisi `0x80`. `0x00` sampai `0x3f` boleh dipakai sementara untuk hash | https://docs.soliditylang.org/en/v0.8.39/internals/layout_in_memory.html | 2026-12-26 |
| Variabel pertama dalam satu slot ditaruh di ujung kanan. Kalau yang berikutnya tidak muat, ia pindah ke slot baru. Struct dan array selalu mulai di slot baru | https://docs.soliditylang.org/en/v0.8.39/internals/layout_in_storage.html | 2026-12-26 |
| Isi mapping ada di `keccak256(kunci . nomorSlot)`. Isi array dinamis mulai di `keccak256(nomorSlot)`, dan slotnya sendiri menyimpan panjang | https://docs.soliditylang.org/en/v0.8.39/internals/layout_in_storage.html | 2026-12-26 |
| `string` sampai 31 byte disimpan bersama panjangnya di satu slot (byte terakhir = panjang x 2). Yang lebih panjang menyimpan panjang x 2 + 1, dan isinya di tempat lain | https://docs.soliditylang.org/en/v0.8.39/internals/layout_in_storage.html | 2026-12-26 |
| `constant` dan `immutable` tidak memakai slot | https://docs.soliditylang.org/en/v0.8.39/internals/layout_in_storage.html | 2026-12-26 |
| Slot kontrak turunan disusun menurut urutan C3, mulai dari induk paling dasar. Variabel dari kontrak berbeda boleh berbagi slot | https://docs.soliditylang.org/en/v0.8.39/internals/layout_in_storage.html | 2026-12-26 |
| Induk ditulis dari yang paling dasar ke yang paling turunan. Urutannya kebalikan dari Python | https://docs.soliditylang.org/en/v0.8.39/contracts.html#multiple-inheritance-and-linearization | 2026-12-26 |
| Membaca slot: 2.100 gas pertama kali dalam satu transaksi, 100 sesudahnya. Menyentuh alamat pertama kali: 2.600 | https://eips.ethereum.org/EIPS/eip-2929 | 2026-12-26 |
| Menulis slot dari 0 ke bukan 0: 20.000 gas. Mengubah slot yang sudah berisi: 2.900. Ditambah 2.100 kalau slotnya belum disentuh | https://eips.ethereum.org/EIPS/eip-2929 dan https://eips.ethereum.org/EIPS/eip-2200 | 2026-12-26 |
| HyperEVM memakai angka yang sama. Terukur dengan sedikit PUSH dan POP ikut terhitung: SLOAD 2.104 lalu 104, SSTORE 0 ke 1 22.105, BALANCE 2.605 lalu 105 | API `eth_call` di https://rpc.hyperliquid.xyz/evm, blok 54889745 | 2026-12-26 |
| Mengosongkan slot memberi pengembalian 4.800 gas, paling banyak seperlima gas transaksi | https://eips.ethereum.org/EIPS/eip-3529 | 2026-12-26 |
| Transfer HYPE biasa memakai 21.000 gas. Ini biaya dasar setiap transaksi, dan tidak termasuk "gas eksekusi" di web ini | API `eth_estimateGas` di https://rpc.hyperliquid.xyz/evm | 2026-12-26 |
| Kode satu kontrak paling banyak 24.576 byte | https://eips.ethereum.org/EIPS/eip-170 | 2026-12-26 |
| `delegatecall` menjalankan kode di alamat tujuan dalam konteks pemanggil. `msg.sender` dan `msg.value` tidak berubah | https://docs.soliditylang.org/en/v0.8.39/introduction-to-smart-contracts.html#delegatecall-and-libraries | 2026-12-26 |
| `delegatecall` ke alamat tanpa kode dianggap berhasil | Diuji di simulator (`PapanSkor`, panggilan kedua) | 2026-12-26 |
| ERC-1967 menetapkan slot logika `0x360894…382bbc` dan slot admin `0xb53127…5d6103`, supaya penjelajah blok bisa menemukannya | https://eips.ethereum.org/EIPS/eip-1967 | 2026-12-26 |
| Isi `_delegate` di OpenZeppelin 5.6.1 sama langkahnya dengan `_teruskan` di lab 3 | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/proxy/Proxy.sol | 2026-12-26 |
| Saat upgrade: jangan mengubah urutan atau tipe variabel lama, jangan menyisipkan di tengah, tambahkan di belakang. Constructor tidak mengisi storage proxy, jadi dipakai initializer | https://docs.openzeppelin.com/upgrades-plugins/writing-upgradeable | 2026-12-26 |
| Transparent proxy memilih menurut pemanggil: admin hanya bicara dengan proxy, orang lain hanya dengan logika. Ini mencegah bentrokan selector | https://docs.openzeppelin.com/upgrades-plugins/proxies | 2026-12-26 |
| `burn(uint256)` dan `collate_propagate_storage(bytes16)` punya selector yang sama. Dalam satu kontrak solc menolaknya | Diuji dengan solc 0.8.39 | 2026-12-26 |
| USD₮0 di HyperEVM ada di `0xb8ce59fc3717ada4c02eadf9682a9e934f625ebb` | API `spotMeta` di https://api.hyperliquid.xyz/info | 2026-12-26 |
| USD₮0 adalah proxy ERC-1967. Slot logikanya berisi `0xf555a12bffaef20cc201a74ae6513cb4aadb34b9`. Kode proxy 2.227 byte, kode logika 18.533 byte. `symbol()` dijawab lewat proxy, sedangkan di alamat logikanya kosong | API `eth_getStorageAt`, `eth_getCode`, `eth_call` di https://rpc.hyperliquid.xyz/evm | 2026-12-26 |
| WHYPE menyimpan `name` di slot 0, `symbol` di slot 1, dan `decimals` (18) di slot 2 | API `eth_getStorageAt` di https://rpc.hyperliquid.xyz/evm | 2026-12-26 |

evm.codes hanya dipakai sebagai pembanding dan tautan bacaan, bukan sumber angka.

**Jangan menulis biaya calldata sebagai angka pasti.** EIP-2028 menetapkan 16 gas per byte bukan nol dan 4 per byte nol. Dengan data `0xff00` hitungannya menjadi 21.020, tetapi `eth_estimateGas` di HyperEVM menjawab 21.185. Penyebabnya belum dipastikan. Cukup tulis bahwa calldata ikut dibayar dan byte nol lebih murah.

## Alur pelajaran

Target sekitar 4.300 kata prosa. Setiap bagian dimulai dengan sesuatu yang bisa diklik atau ditebak dalam satu layar pertama.

| Bagian | Isi | Komponen | Kata |
|---|---|---|---|
| Pembuka | Pewawancara menunjuk `saldo[msg.sender] += msg.value` dan bertanya, "apa yang terjadi di bawah baris ini?" Sesudah modul ini pelajar bisa menjawab sampai nomor slot dan gasnya | - | 120 |
| 1. Panggilan adalah deretan byte | `dis` di Python, lalu calldata `tambah(7)`: 4 byte selector, 32 byte argumen. Tebak: apa yang terjadi kalau selector tidak dikenal? | Kuis 1, Penelusur (kartu "Pilih fungsi") | 550 |
| 2. Stack dan memory | Stack sebagai tumpukan, 16 teratas, "Stack too deep". Memory hilang saat panggilan selesai | Penelusur `Loket.tambah(7)`, `tambah(5)`, `total()` | 650 |
| 3. Storage | Satu slot 32 byte. Packing, mapping, array, string. `private` bukan rahasia, sekarang dengan bukti | Penjelajah `Lemari`, PetaSlot, Penelusur `BukuSaldo`, Lab 1, latihan `Peti` | 900 |
| 4. Gas | Tabel timbangan: tebak dulu, lalu buka hasil. Slot dingin dan hangat. Optimizer | Kuis 3 dan 4, tabel terlipat, Lab 2 | 650 |
| 5. Warisan bercabang | Tebak urutan event `Bawah.jalan()`. Kebalikan Python. Hubungannya dengan slot | Penjelajah `Bawah`, Kuis 5 | 350 |
| 6. Meminjam kode orang lain | `call` lawan `delegatecall`, tabrakan `PapanSkor`, proxy, membaca `_delegate`, USD₮0, initializer, bentrokan selector, transparent lawan UUPS, ERC-7201 | Penjelajah `Peminjam` dan `PapanSkor`, Penelusur `ProxyMini`, Lab 3 | 900 |
| Tantangan dan penutup | Proxy dari file kosong. HypeJar v3 di belakang proxy. Tiga hal yang perlu diingat | Editor lab 3, Wawancara | 180 |

Tidak ada bagian prosa panjang di antara penjelasan proxy dan lab 3. Bahan USD₮0, transparent, UUPS, dan ERC-7201 ditaruh **sesudah** lab 3.

### Istilah, dan tempat pertama dijelaskan

| Bagian | Istilah |
|---|---|
| 1 | bytecode (kode yang dibaca EVM), opcode (satu perintah), calldata (byte yang dikirim ke fungsi; pelajar sudah mengenal kata kunci `calldata` untuk parameter), selector (sudah disebut sekilas, sekarang didefinisikan), ABI (aturan menulis argumen menjadi byte), hex dan `0x` |
| 2 | stack, memory, word (32 byte), `PUSH`, `DUP`, `SWAP`, `JUMPI` (lompat kalau bukan 0), penunjuk memory kosong |
| 3 | slot, packing (berbagi slot), offset (letak byte di dalam slot), hash dan `keccak256`, `>>` (geser bit), `assembly`, `sload`, `:=` |
| 4 | gas eksekusi, dingin dan hangat (pertama disentuh atau sudah disentuh dalam transaksi ini), pengembalian gas, optimizer, `constant` (ulangan), `unchecked` |
| 5 | linearisasi, MRO (Python) |
| 6 | `delegatecall`, proxy, kontrak logika, upgrade, tabrakan storage, `fallback`, `sstore`, initializer, `delegatecall(gas(), ...)`, `calldatacopy`, `returndatacopy`, `switch`, bentrokan selector, UUPS |

Aturan kata: **"slot"** hanya untuk storage. **"letak"** untuk posisi byte di dalam slot. **"kontrak logika"** dipakai terus, jangan diganti "implementasi" kecuali saat menyebut nama `implementation` di event. **"panggilan"** satu kali memanggil fungsi, **"transaksi"** yang dikirim pengguna. Di Penjelajah dan Penelusur keduanya sama, dan ini perlu disebut sekali.

### Sintaks yang harus muncul sebelum dipakai

| Dipakai di | Sintaks | Diperkenalkan lewat |
|---|---|---|
| Lab 1 | `bytes32`, `uint256(isi)`, `uint160`, `uint64(angka)` membuang bit kiri, `angka >> 160`, `keccak256(abi.encode(a, b))` | Contoh membuka slot 0 `Lemari`, dengan tipe yang **berbeda urutannya** dari lab |
| Lab 1 | `assembly { isi := sload(slot) }` | `Lemari.isiSlot`, dibaca per kata |
| Lab 2 | `type(uint128).max`, `Akun({saldo: ..., aktif: true})`, `Akun storage a` | Ulangan modul 4 dan 5, satu contoh pendek |
| Lab 2 | `calldata` untuk array | Tabel timbangan |
| Lab 3 | `fallback() external payable`, `sstore(slot, isi)`, `logika.code.length` | `ProxyMini` di Penelusur dan satu kalimat |
| Lab 3 | `logika.delegatecall(data)` | `Peminjam` |

Contoh membuka slot untuk bagian 3. Jawaban lab memakai pola yang sama dengan variabel lain:

```solidity
// Slot 0 Lemari: setoran (uint128), dibukaPada (uint64), aktif (bool)
uint256 angka = uint256(isi);
uint128 setoran = uint128(angka);         // 128 bit paling kanan
uint64 dibukaPada = uint64(angka >> 128); // buang 128 bit itu, ambil 64 bit berikutnya
```

### Perbandingan dengan Python, dan batasnya

| Python | EVM | Di mana menyesatkan |
|---|---|---|
| `dis.dis(f)`: `LOAD_FAST`, `LOAD_FAST`, `BINARY_OP`, `RETURN_VALUE` | `PUSH`, `SLOAD`, `ADD`, `SSTORE` | Sama-sama stack machine. Isi stack Python adalah objek, isi stack EVM selalu 32 byte tanpa tipe. EVM tidak tahu mana alamat dan mana angka |
| Memanggil fungsi lewat nama | Selector 4 byte | Kontrak tidak menyimpan nama fungsi. Kalau 4 byte itu cocok, kodenya berjalan |
| `dict` | `mapping` | Mapping tidak punya daftar kunci dan tidak bisa bentrok dengan variabel lain secara praktis, karena letaknya hasil hash. Kunci yang tidak ada berisi 0 |
| Atribut di `__dict__` | Slot | Python mencari atribut menurut **nama**. Kode Solidity yang sudah di-compile hanya tahu **nomor slot**. Inilah sebab tabrakan storage |
| `class Bawah(Kiri, Kanan)`: Bawah, Kiri, Kanan, Dasar | `contract Bawah is Kiri, Kanan`: Bawah, Kanan, Kiri, Dasar | Algoritmanya sama (C3), urutan penulisannya kebalikan |
| `PapanSkor.tambah(objekLain)`, meminjam method untuk objek lain | `delegatecall` | Mirip, tetapi Python tetap mencari atribut menurut nama. `delegatecall` menulis ke nomor slot yang sama walaupun artinya lain |
| `timeit` | Selisih gas | Gas selalu sama untuk keadaan yang sama, tidak naik turun seperti waktu. Yang mengubahnya: isi storage, slot hangat, versi compiler, dan optimizer |

### Tabel timbangan untuk bagian 4

Kontrak kembar, masing-masing hanya berbeda satu hal. Gas eksekusi, satu panggilan. Pelajar menebak dulu, lalu membuka tabelnya (`<details>`).

| Yang dibandingkan | Tanpa optimizer | Dengan optimizer | Kesimpulan yang boleh ditulis |
|---|---|---|---|
| Mengisi 3 nilai pertama kali: 3 slot lawan 1 slot | 66.720 lawan 23.176 | 66.505 lawan 22.423 | Paling besar. Jumlah slot baru menentukan |
| Menjumlahkan 10 kali: tulis storage tiap putaran lawan sekali di akhir | 9.899 lawan 7.953 | 8.462 lawan 6.490 | Berguna di kedua keadaan |
| Angka tetap: storage lawan `constant` | 2.409 lawan 310 | 2.244 lawan 145 | Satu SLOAD hilang. `immutable` sama dengan `constant` |
| Array 10 isi: `memory` lawan `calldata` | 6.333 lawan 3.726 | 3.205 lawan 2.223 | Berguna untuk array yang hanya dibaca |
| Penghitung `uint8` lawan `uint256` | 4.397 lawan 3.091 | 2.390 lawan 1.514 | Tipe kecil **lebih mahal** kalau tidak berbagi slot |
| Satu nilai di storage: `uint64` lawan `uint256` | 22.544 lawan 22.492 | 22.329 lawan 22.287 | Sama, sedikit lebih mahal |
| Baca variabel yang sama 2 kali lawan simpan dulu di variabel lokal | 2.756 lawan 2.669 | 2.370 lawan 2.372 | Dengan optimizer tidak ada bedanya di contoh ini |
| `i++` lawan `++i`, 10 putaran | 3.091 lawan 3.041 | 1.514 lawan 1.514 | Takhayul kalau optimizer menyala |
| `> 0` lawan `!= 0` | 401 lawan 401 | 221 lawan 221 | Takhayul |
| `require` dengan teks 24 huruf lawan custom error, saat ditolak | 684 lawan 435 | 315 lawan 261 | Custom error lebih murah dan kodenya lebih kecil |
| Tambah biasa lawan `unchecked` | 756 lawan 577 | 329 lawan 239 | Kecil. Bayarannya pemeriksaan luapan yang hilang |

Catatan yang wajib ikut: hasil ini milik solc 0.8.39 dan kontrak kecil ini. Urutan fungsi juga menggeser gas sekitar 22 per fungsi, karena selector dicocokkan satu per satu.

Biaya menulis slot yang sama di transaksi terpisah, dengan optimizer: 0 ke 5 22.287, 5 ke 6 5.187, 6 ke 6 2.387, 6 ke 0 5.187.

### Pesan compiler untuk bagian "rusak"

| Kode | Pesan solc 0.8.39 |
|---|---|
| `contract X is Kiri, Dasar {}` | `Linearization of inheritance graph impossible`. Python: `TypeError: Cannot create a consistent method resolution order (MRO)` |
| `override` tanpa daftar di `Bawah` | `Function needs to specify overridden contracts "Kanan" and "Kiri".` |
| 17 variabel lokal dan parameter dalam satu fungsi | `Stack too deep. Try compiling with --via-ir ...` |
| Mengubah isi array `calldata` | `Calldata arrays are read-only.` |
| Mengubah `constant` | `Cannot assign to a constant variable.` |
| Dua fungsi dengan selector sama dalam satu kontrak | `Function signature hash collision for collate_propagate_storage(bytes16)` |

## Kontrak contoh

### `Loket` dan `BukuSaldo` (Penelusur)

```solidity
contract Loket {
    uint256 public total;

    function tambah(uint256 jumlah) external {
        total += jumlah;
    }
}
```

```solidity
contract BukuSaldo {
    address public pembuat;
    mapping(address penabung => uint256) public saldo;

    function catat(uint256 jumlah) external {
        saldo[msg.sender] += jumlah;
    }
}
```

### `Lemari` (Penjelajah, `tampilkanSlot`, `utama={['catat', 'tulis', 'isiSlot']}`)

```solidity
contract Lemari {
    uint128 public setoran;
    uint64 public dibukaPada;
    bool public aktif;
    uint256 public total;
    mapping(address penabung => uint256) public saldo;
    uint256[] public riwayat;
    string public catatan;

    function catat(uint128 jumlah) external {
        setoran = jumlah;
        dibukaPada = uint64(block.timestamp);
        aktif = true;
        total += jumlah;
        saldo[msg.sender] += jumlah;
        riwayat.push(jumlah);
    }

    function tulis(string calldata teks) external {
        catatan = teks;
    }

    /// Isi mentah satu slot, 32 byte apa adanya.
    function isiSlot(uint256 nomor) external view returns (bytes32 isi) {
        assembly {
            isi := sload(nomor)
        }
    }
}
```

Hasil pasti. Ani memanggil `catat(7)`, lalu Budi `catat(5)`:

| Slot | Isi |
|---|---|
| 0 | `0x0000000000000001` `000000006b2db200` `00000000000000000000000000000005`. Dari kiri: `aktif` 1, `dibukaPada` 1798156800, `setoran` 5 |
| 1 | `total` 12 |
| 2 | 0. Slot mapping tidak berisi apa pun |
| `0x533c587b…f613de` | `saldo[Ani]` 7 |
| 3 | 2, panjang `riwayat` |
| `0xc2575a0e…71f85b` dan `…5c` | 7 dan 5 |
| 4 | 0. Sesudah `tulis("halo")`: `0x68616c6f…08`, teks dan 4 x 2. Sesudah teks 54 huruf: `0x…6d`, yaitu 54 x 2 + 1 |

Percobaan: panggil `isiSlot(0)` dan potong sendiri menjadi tiga bagian. **Cek hasil:** 1, waktu, dan 5.
Percobaan: `isiSlot(2)`. **Cek hasil:** 0, walaupun Ani dan Budi punya saldo.

### `Peti` (latihan tanpa sumber)

```solidity
contract Peti {
    bool public terbuka;

    error Salah();

    function buka(uint256 kode) external {
        unchecked {
            if (kode * 3 + 7 != 1000) revert Salah();
        }
        terbuka = true;
    }
}
```

Pelajar melihat Penelusur **tanpa kode Solidity**. Tugasnya menemukan `kode` yang membuka peti. Petunjuk bertingkat: cari `MUL`, `ADD`, dan `EQ`. Jawaban: kode x 3 + 7 = 1.000, jadi 331.

- `buka(5)`: 0x5, 0xf, 0x16, dibandingkan dengan 0x3e8, ditolak dengan `0x284c1f19`.
- `buka(331)`: 0x14b, 0x3e1, 0x3e8, cocok, lalu SSTORE.
- **Cek hasil:** `terbuka` menjadi `true`.

### `Urutan` (Penjelajah, kontrak `Bawah`)

```solidity
contract Dasar {
    uint256 public d = 1;

    event Lewat(string kontrak);

    function jalan() public virtual {
        emit Lewat("Dasar");
    }
}

contract Kiri is Dasar {
    uint256 public ki = 2;

    function jalan() public virtual override {
        emit Lewat("Kiri");
        super.jalan();
    }
}

contract Kanan is Dasar {
    uint256 public ka = 3;

    function jalan() public virtual override {
        emit Lewat("Kanan");
        super.jalan();
    }
}

contract Bawah is Kiri, Kanan {
    uint256 public b = 4;

    function jalan() public override(Kiri, Kanan) {
        emit Lewat("Bawah");
        super.jalan();
    }
}
```

Hasil: event Bawah, Kanan, Kiri, Dasar. Slot: `d` 0, `ki` 1, `ka` 2, `b` 3. Slot berjalan dari yang paling dasar, `super` berjalan dari yang paling turunan.
Rusak: tukar menjadi `is Kanan, Kiri`. **Cek hasil:** event Bawah, Kiri, Kanan, Dasar. Slot `ka` 1 dan `ki` 2, jadi menukar urutan induk di versi baru juga menggeser data.

### `Peminjam` (Penjelajah)

```solidity
contract Pencatat {
    uint256 public angka;
    address public pengisi;

    function isi(uint256 baru) external {
        angka = baru;
        pengisi = msg.sender;
    }
}

/// Urutan variabelnya sengaja sama dengan Pencatat, ditambah satu di belakang.
contract Peminjam {
    uint256 public angka;
    address public pengisi;
    Pencatat public pencatat = new Pencatat();

    error Gagal();

    function lewatCall(uint256 baru) external {
        pencatat.isi(baru);
    }

    function lewatDelegatecall(uint256 baru) external {
        (bool ok, ) = address(pencatat).delegatecall(abi.encodeCall(Pencatat.isi, (baru)));
        if (!ok) revert Gagal();
    }

    function isiPencatat() external view returns (uint256 angkaDiSana, address pengisiDiSana) {
        return (pencatat.angka(), pencatat.pengisi());
    }
}
```

| Langkah | Storage `Peminjam` | Storage `Pencatat` |
|---|---|---|
| Budi `lewatCall(7)` | tidak berubah | `angka` 7, `pengisi` alamat `Peminjam` |
| Budi `lewatDelegatecall(9)` | `angka` 9, `pengisi` Budi | tetap 7 |

### `PapanSkor` (Penjelajah, tabrakan)

```solidity
contract LogikaSkor {
    uint256 public skor;

    function tambah(uint256 jumlah) external {
        skor += jumlah;
    }
}

contract PapanSkor {
    address public logika = address(new LogikaSkor());
    uint256 public skor;

    error Gagal();

    function tambah(uint256 jumlah) external {
        (bool ok, ) = logika.delegatecall(abi.encodeCall(LogikaSkor.tambah, (jumlah)));
        if (!ok) revert Gagal();
    }
}
```

Tebak dulu: sesudah `tambah(5)`, berapa `skor`? **Cek hasil:** `skor` tetap 0. `logika` bertambah 5, dari `0xe6fa…467a` menjadi `0xe6fa…467f`. `tambah(5)` kedua berhasil tetapi tidak mengubah apa pun, karena alamat baru itu tidak punya kode. Tidak ada satu pun yang revert.

### `ProxyMini` (Penelusur)

```solidity
contract Pencatat {
    uint256 public angka;

    function isi(uint256 baru) external {
        angka = baru;
    }
}

contract ProxyMini {
    // Slot jauh, supaya tidak bertabrakan dengan variabel milik Pencatat.
    bytes32 private constant SLOT_LOGIKA = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;

    constructor(address logika) {
        assembly {
            sstore(SLOT_LOGIKA, logika)
        }
    }

    fallback() external payable {
        assembly {
            let logika := sload(SLOT_LOGIKA)
            calldatacopy(0, 0, calldatasize())
            let berhasil := delegatecall(gas(), logika, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch berhasil
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }
}
```

## Lab

Aturan untuk ketiganya:

- Ketiga lab berdiri sendiri. Petunjuk bertingkat sudah ditulis di folder draf, dan jawaban penuh ada di petunjuk terakhir.
- Pesan gagal menyebut nilai yang seharusnya dan yang terjadi. Di lab gas, pesannya juga menanyakan penyebab.
- Setiap folder berisi `benar-*.sol`, yaitu jawaban benar yang bentuknya berbeda. Semuanya lulus.
- Compiler lab tetap tanpa optimizer.

### Lab 1: `lab/1-baca-slot/`

Membaca kontrak yang semua variabelnya `private`. Pelajar hanya menulis `PembacaArsip`.

```solidity
/// Kontrak orang lain. Semua variabelnya private. Jangan diubah.
contract Arsip {
    struct Celengan {
        uint256 saldo;
        uint256 target;
    }

    address private _pemilik;
    uint64 private _dibukaPada;
    bool private _aktif;
    uint256 private _total;
    mapping(address penabung => uint256) private _poin;
    address[] private _daftar;
    mapping(address penabung => Celengan) private _celengan;

    constructor(address pemilik, uint64 dibukaPada, bool aktif) {
        _pemilik = pemilik;
        _dibukaPada = dibukaPada;
        _aktif = aktif;
    }

    function catat(address penabung, uint256 poin, uint256 saldo, uint256 target) external {
        _total += saldo;
        _poin[penabung] = poin;
        _daftar.push(penabung);
        _celengan[penabung] = Celengan(saldo, target);
    }

    /// Meniru eth_getStorageAt: isi satu slot, apa adanya.
    function ambilSlot(bytes32 slot) external view returns (bytes32 isi) {
        assembly {
            isi := sload(slot)
        }
    }
}

/// Menghitung letak data Arsip. Tidak memanggil Arsip sama sekali.
contract PembacaArsip {
    /// Memecah isi slot 0 menjadi tiga variabel yang berbagi slot itu.
    function bukaSlot0(bytes32 isi) external pure returns (address pemilik, uint64 dibukaPada, bool aktif) {
        // TODO 1: ambil ketiganya dari isi. Variabel pertama ada di ujung kanan.
    }

    /// Letak _poin[penabung].
    function slotPoin(address penabung) external pure returns (bytes32) {
        // TODO 2: cari dulu nomor slot _poin, lalu hitung letak isinya.
    }

    /// Letak _daftar[nomor]. Nomor pertama adalah 0.
    function slotDaftar(uint256 nomor) external pure returns (bytes32) {
        // TODO 3: isi array dimulai dari keccak256 nomor slotnya.
    }

    /// Letak _celengan[penabung].target.
    function slotTarget(address penabung) external pure returns (bytes32) {
        // TODO 4: struct menempati slot berurutan, mulai dari letak isi mapping.
    }
}
```

Letak yang benar: `_pemilik`, `_dibukaPada`, `_aktif` di slot 0, `_total` 1, `_poin` 2, `_daftar` 3, `_celengan` 4.

Solusi, bagian `PembacaArsip`:

```solidity
contract PembacaArsip {
    /// Memecah isi slot 0 menjadi tiga variabel yang berbagi slot itu.
    function bukaSlot0(bytes32 isi) external pure returns (address pemilik, uint64 dibukaPada, bool aktif) {
        uint256 angka = uint256(isi);
        pemilik = address(uint160(angka));
        dibukaPada = uint64(angka >> 160);
        aktif = uint8(angka >> 224) == 1;
    }

    /// Letak _poin[penabung].
    function slotPoin(address penabung) external pure returns (bytes32) {
        return keccak256(abi.encode(penabung, 2));
    }

    /// Letak _daftar[nomor]. Nomor pertama adalah 0.
    function slotDaftar(uint256 nomor) external pure returns (bytes32) {
        return bytes32(uint256(keccak256(abi.encode(3))) + nomor);
    }

    /// Letak _celengan[penabung].target.
    function slotTarget(address penabung) external pure returns (bytes32) {
        return bytes32(uint256(keccak256(abi.encode(penabung, 4))) + 1);
    }
}
```

| Tes | Yang diperiksa |
|---|---|
| `testBukaSlot0` | Slot 0 kontrak sungguhan: Citra, 1798156800, `true` |
| `testBukaSlot0NilaiUjung` | `type(uint64).max` dengan `false`, lalu alamat nol dan waktu 0 dengan `true` |
| `testSlotPoin` | Ani 33 dan Budi 22 |
| `testSlotDaftar` | Nomor 0, 1, 2, dan nomor 3 yang masih kosong |
| `testSlotTarget` | Ani 90 dan Budi 70 |

Kode awal lulus 0 dari 5.

| Jawaban salah | Tes yang menangkap | Pesan |
|---|---|---|
| `salah-kunci-terbalik` (nomor slot di depan kunci) | SlotPoin | slotPoin(Ani) menunjuk slot yang berisi 0, seharusnya 33 |
| `salah-encode-packed` | SlotPoin | sama |
| `salah-hitung-variabel` (lupa packing, semua nomor geser 2) | SlotPoin, SlotDaftar, SlotTarget | slotPoin(Ani) … berisi 9, seharusnya 33 |
| `salah-array-seperti-mapping` | SlotDaftar | … berisi alamat nol, seharusnya alamat Ani |
| `salah-array-tanpa-hash` | SlotDaftar | … berisi 0x…03, yaitu panjang arraynya |
| `salah-struct-lupa-geser` | SlotTarget | … berisi 9, seharusnya 90. Ini `saldo`, bukan `target` |
| `salah-struct-geser-32` | SlotTarget | … berisi 0, seharusnya 90 |
| `salah-geser-byte` (geser 20, bukan 160) | BukaSlot0, NilaiUjung | dibukaPada seharusnya 1798156800, ternyata 0 |
| `salah-dari-kiri` | BukaSlot0, NilaiUjung | pemilik seharusnya alamat Citra, ternyata 0x… |
| `salah-aktif-selalu-benar` | NilaiUjung | aktif seharusnya false, ternyata true |

Rusak sesudah lulus: tukar `_dibukaPada` dan `_aktif` di `Arsip`. **Cek hasil:** hanya dua tes slot 0 yang gagal, karena nomor slot lain tidak bergeser.

### Lab 2: `lab/2-hemat-gas/`

Kontrak yang benar tetapi boros. Semua tes perilaku lulus sejak awal, dan harus tetap lulus.

```solidity
/// Buku tabungan bersama. Hitungannya benar, tetapi boros gas.
contract BukuTabungan {
    // TODO 1: buat isi struct ini muat di satu slot. Tipe dan urutannya boleh diubah.
    struct Akun {
        bool aktif;
        uint256 saldo;
        uint256 bukaPada;
    }

    // TODO 2: angka ini tidak pernah berubah. Haruskah ia tinggal di storage?
    uint256 public batasOrang = 100;
    uint256 public totalSimpanan;
    mapping(address penabung => Akun) internal _akun;

    error SudahAktif();
    error BelumAktif(address penabung);
    error TerlaluBesar();
    error TerlaluBanyakOrang(uint256 maksimum, uint256 diminta);

    /// Membuka akun pemanggil dengan saldo awal, terkunci selama `lama` detik.
    function buka(uint256 saldoAwal, uint32 lama) external {
        if (_akun[msg.sender].aktif) revert SudahAktif();
        // TODO 1: kalau tipe saldo mengecil, tolak angka yang tidak muat dengan TerlaluBesar.
        _akun[msg.sender].aktif = true;
        _akun[msg.sender].saldo = saldoAwal;
        _akun[msg.sender].bukaPada = block.timestamp + lama;
        totalSimpanan += saldoAwal;
    }

    /// Menambah saldo setiap penerima sebanyak `jumlah`. Alamat yang sama boleh muncul dua kali.
    function bagikan(address[] memory penerima, uint256 jumlah) external {
        // TODO 3: apa yang dibaca atau ditulis berulang, padahal cukup sekali?
        for (uint256 i = 0; i < penerima.length; i++) {
            if (penerima.length > batasOrang) revert TerlaluBanyakOrang(batasOrang, penerima.length);
            if (!_akun[penerima[i]].aktif) revert BelumAktif(penerima[i]);
            _akun[penerima[i]].saldo += jumlah;
            totalSimpanan += jumlah;
        }
    }

    function akunDari(address penabung) external view returns (uint256 saldo, uint256 bukaPada, bool aktif) {
        Akun storage a = _akun[penabung];
        return (a.saldo, a.bukaPada, a.aktif);
    }
}
```

Solusi, bagian yang berubah:

```solidity
    /// 16 + 8 + 1 = 25 byte, jadi muat di satu slot.
    struct Akun {
        uint128 saldo;
        uint64 bukaPada;
        bool aktif;
    }

    uint256 public constant batasOrang = 100;

    /// Membuka akun pemanggil dengan saldo awal, terkunci selama `lama` detik.
    function buka(uint256 saldoAwal, uint32 lama) external {
        if (_akun[msg.sender].aktif) revert SudahAktif();
        if (saldoAwal > type(uint128).max) revert TerlaluBesar();
        _akun[msg.sender] = Akun({saldo: uint128(saldoAwal), bukaPada: uint64(block.timestamp + lama), aktif: true});
        totalSimpanan += saldoAwal;
    }

    /// Menambah saldo setiap penerima sebanyak `jumlah`. Alamat yang sama boleh muncul dua kali.
    function bagikan(address[] calldata penerima, uint256 jumlah) external {
        uint256 banyak = penerima.length;
        if (banyak > batasOrang) revert TerlaluBanyakOrang(batasOrang, banyak);
        for (uint256 i = 0; i < banyak; i++) {
            Akun storage a = _akun[penerima[i]];
            if (!a.aktif) revert BelumAktif(penerima[i]);
            uint256 baru = a.saldo + jumlah;
            if (baru > type(uint128).max) revert TerlaluBesar();
            a.saldo = uint128(baru);
        }
        totalSimpanan += jumlah * banyak;
    }
```

| Tes | Batas gas | Kode awal | Solusi |
|---|---|---|---|
| `testGasBuka` | 30.000 | 68.679 | 25.122 |
| `testGasBagikan`, 50 alamat | 127.000 | 142.622 | 112.470 |
| `testGasBatasOrang` | 1.500 | 3.060 | 961 |

Batas dipilih di antara jawaban benar termahal (121.686) dan jawaban yang masih menulis storage di setiap putaran (132.312). **Batas ini hanya benar sesudah mesin diperbaiki.** Tanpa perbaikan, angka jawaban salah itu turun menjadi 115.512 dan lolos.

Memindahkan `totalSimpanan` ke luar putaran saja sudah cukup untuk lulus `testGasBagikan` (122.734). Itu disengaja: tes tidak menuntut satu bentuk jawaban.

Tes perilaku: `testBukaMencatatAkun`, `testBukaDuaKaliDitolak`, `testBagikanMenambahSemua`, `testAlamatGandaDapatDuaKali`, `testBagikanKeYangBelumAktifDitolak`, `testBatasOrang` (tepat 100 diterima, 101 ditolak), `testAngkaBesarTidakDipotong` (tepat `type(uint128).max` diterima, satu di atasnya tidak boleh terpotong), `testPenjumlahanMeluapDitolak`.

Kode awal lulus 8 dari 11.

| Jawaban salah | Tes yang menangkap |
|---|---|
| `salah-urutan-struct` (`bool`, `uint256`, `uint64`) | GasBuka: 68.705 gas |
| `salah-batas-tetap-state` | GasBatasOrang: 3.060 gas |
| `salah-total-tiap-putaran` | GasBagikan: 132.312 gas |
| `salah-potong-diam-diam` (cast tanpa pemeriksaan di `buka`) | AngkaBesar: angka yang tidak muat harus ditolak, bukan dipotong |
| `salah-potong-saat-bagikan` | AngkaBesar: saldo terbesar menjadi 0 |
| `salah-saldo-uint64`, `salah-bukapada-uint32` | AngkaBesar |
| `salah-unchecked-semua` | PenjumlahanMeluap: saldo menjadi 99 |
| `salah-lupa-tulis-kembali`, `salah-total-satu-kali` | BagikanMenambahSemua, AlamatGanda |
| `salah-saldo-di-memory` | BagikanMenambahSemua, AlamatGanda, BatasOrang |
| `salah-tanpa-cek-batas`, `salah-batas-tepat` | BatasOrang |
| `salah-tanpa-cek-aktif` | BagikanKeYangBelumAktif |

Rusak sesudah lulus: hapus `if (baru > type(uint128).max)`. **Cek hasil:** satu tes gagal, dengan saldo 0. Uang orang hilang tanpa satu pun revert. Inilah harga penghematan yang tidak diperiksa.

Yang jujur perlu ditulis sesudah lab: `calldata` di kode awal **menaikkan** gas tanpa optimizer (142.622 menjadi 158.224), dan di solusi hampir tidak berpengaruh (112.470 lawan 111.968 dengan `memory`). Tabel timbangan menunjukkan hasil sebaliknya untuk fungsi yang lebih kecil. Pelajarannya: ukur di kontrakmu sendiri.

### Lab 3: `lab/3-proxy/`

`CelenganV1` dan `_teruskan` diberikan. Pelajar menulis empat potongan: `_baca` dan `_tulis`, `fallback`, `naikkan` dan `_pasang`, lalu memperbaiki letak variabel V2.

```solidity
/// Versi pertama. Sudah dipakai orang, jadi kodenya tidak bisa diubah lagi.
contract CelenganV1 {
    address public pemilik;
    uint256 public totalSimpanan;
    mapping(address penabung => uint256) public saldoDari;

    event Disetor(address indexed penabung, uint256 jumlah);

    error SudahDimulai();
    error SaldoKurang(uint256 tersedia, uint256 diminta);
    error KirimGagal(address penerima, uint256 jumlah);

    /// Hanya mengisi storage kontrak ini sendiri, supaya orang lain tidak bisa memanggil mulai di sini.
    constructor() {
        pemilik = address(1);
    }

    /// Pengganti constructor untuk proxy. Hanya berhasil satu kali.
    function mulai(address pemilik_) external {
        if (pemilik != address(0)) revert SudahDimulai();
        pemilik = pemilik_;
    }

    function setor() external payable {
        saldoDari[msg.sender] += msg.value;
        totalSimpanan += msg.value;
        emit Disetor(msg.sender, msg.value);
    }

    function tarik(uint256 jumlah) external {
        uint256 tersedia = saldoDari[msg.sender];
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        saldoDari[msg.sender] = tersedia - jumlah;
        totalSimpanan -= jumlah;
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        if (!ok) revert KirimGagal(msg.sender, jumlah);
    }
}

/// Alamat yang dipakai pengguna. Datanya di sini, kodenya di kontrak logika.
contract Proxy {
    // Dua slot baku dari ERC-1967.
    bytes32 private constant SLOT_LOGIKA = 0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;
    bytes32 private constant SLOT_ADMIN = 0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103;

    event Upgraded(address indexed implementation);

    error BukanAdmin(address pemanggil);
    error TanpaKode(address tujuan);
    error MulaiGagal();

    /// `data` langsung dijalankan dengan kode logika, misalnya panggilan mulai(pemilik).
    constructor(address logika, bytes memory data) {
        _tulis(SLOT_ADMIN, msg.sender);
        _pasang(logika);
        (bool ok, ) = logika.delegatecall(data);
        if (!ok) revert MulaiGagal();
    }

    // TODO 2: tulis fallback yang meneruskan panggilan ke kontrak logika.

    receive() external payable {
        _teruskan(_baca(SLOT_LOGIKA));
    }

    /// Mengganti kontrak logika. Hanya untuk admin.
    function naikkan(address logikaBaru) external {
        // TODO 3: tolak pemanggil selain admin dengan BukanAdmin, lalu pasang logikaBaru.
    }

    function _pasang(address logika) internal {
        // TODO 3: tolak alamat tanpa kode dengan TanpaKode. Kalau ada kodenya, catat di SLOT_LOGIKA
        // dan terbitkan Upgraded.
    }

    function _baca(bytes32 slot) internal view returns (address isi) {
        // TODO 1: baca satu slot dengan assembly.
    }

    function _tulis(bytes32 slot, address isi) internal {
        // TODO 1: tulis satu slot dengan assembly.
    }

    /// Meneruskan panggilan dan jawabannya apa adanya. Isinya sama dengan _delegate milik OpenZeppelin.
    function _teruskan(address logika) internal {
        assembly {
            calldatacopy(0, 0, calldatasize())
            let berhasil := delegatecall(gas(), logika, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch berhasil
            case 0 { revert(0, returndatasize()) }
            default { return(0, returndatasize()) }
        }
    }
}

/// Rancangan versi kedua dari temanmu. Pemilik bisa menjeda setoran dan membatasi besarnya.
// TODO 4: fungsinya sudah benar, tetapi letak variabelnya merusak data lama. Perbaiki.
contract CelenganV2 {
    address public pemilik;
    uint256 public batasSetoran;
    bool public dijeda;
    uint256 public totalSimpanan;
    mapping(address penabung => uint256) public saldoDari;

    event Disetor(address indexed penabung, uint256 jumlah);

    error SudahDimulai();
    error BukanPemilik(address pemanggil);
    error SedangDijeda();
    error MelebihiBatas(uint256 batas, uint256 diminta);
    error SaldoKurang(uint256 tersedia, uint256 diminta);
    error KirimGagal(address penerima, uint256 jumlah);

    constructor() {
        pemilik = address(1);
    }

    function mulai(address pemilik_) external {
        if (pemilik != address(0)) revert SudahDimulai();
        pemilik = pemilik_;
    }

    /// Batas 0 berarti tanpa batas.
    function atur(bool dijeda_, uint256 batasSetoran_) external {
        if (msg.sender != pemilik) revert BukanPemilik(msg.sender);
        dijeda = dijeda_;
        batasSetoran = batasSetoran_;
    }

    function setor() external payable {
        if (dijeda) revert SedangDijeda();
        if (batasSetoran != 0 && msg.value > batasSetoran) revert MelebihiBatas(batasSetoran, msg.value);
        saldoDari[msg.sender] += msg.value;
        totalSimpanan += msg.value;
        emit Disetor(msg.sender, msg.value);
    }

    function tarik(uint256 jumlah) external {
        uint256 tersedia = saldoDari[msg.sender];
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        saldoDari[msg.sender] = tersedia - jumlah;
        totalSimpanan -= jumlah;
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        if (!ok) revert KirimGagal(msg.sender, jumlah);
    }
}
```

Solusi, bagian `Proxy`:

```solidity
    fallback() external payable {
        _teruskan(_baca(SLOT_LOGIKA));
    }

    receive() external payable {
        _teruskan(_baca(SLOT_LOGIKA));
    }

    /// Mengganti kontrak logika. Hanya untuk admin.
    function naikkan(address logikaBaru) external {
        if (msg.sender != _baca(SLOT_ADMIN)) revert BukanAdmin(msg.sender);
        _pasang(logikaBaru);
    }

    function _pasang(address logika) internal {
        if (logika.code.length == 0) revert TanpaKode(logika);
        _tulis(SLOT_LOGIKA, logika);
        emit Upgraded(logika);
    }

    function _baca(bytes32 slot) internal view returns (address isi) {
        assembly {
            isi := sload(slot)
        }
    }

    function _tulis(bytes32 slot, address isi) internal {
        assembly {
            sstore(slot, isi)
        }
    }
```

Urutan variabel V2 yang benar: `pemilik`, `totalSimpanan`, `saldoDari`, `batasSetoran`, `dijeda`. `benar-isi-celah-slot-0` menaruh `dijeda` tepat sesudah `pemilik`. Itu juga lulus, karena `address` hanya memakai 20 byte dan sisa slot 0 masih kosong. Bahas sesudah lab: aman di sini, tetapi OpenZeppelin tetap menyarankan menambah di belakang.

| Tes | Yang diperiksa |
|---|---|
| `testDataTinggalDiProxy` | Saldo, total, dan HYPE ada di proxy, bukan di kontrak logika |
| `testErrorDanHypeDiteruskan` | Custom error dari logika sampai ke pemanggil, dan penarikan mengirim HYPE |
| `testMulaiHanyaSekali` | `mulai` kedua ditolak dengan `SudahDimulai` |
| `testAlamatTanpaKodeDitolak` | `TanpaKode` |
| `testSlotBaku` | Isi kedua slot ERC-1967 dan slot 0, dibaca dengan menaikkan proxy ke kontrak `Pengintip` |
| `testHanyaAdminYangMenaikkan` | `BukanAdmin`, dan event `Upgraded` |
| `testDataSelamatSesudahNaik` | Pemilik, total, dan saldo sama sesudah naik. Variabel baru mulai dari 0 |
| `testFiturBaruV2` | Jeda dan batas setoran, tepat di batas dan 1 wei di atasnya |

Kode awal lulus 0 dari 8. Tes dibagi menjadi dua kontrak turunan `Dasar`, supaya peringatan ukuran 24.576 byte tidak muncul.

| Jawaban salah | Lulus | Pesan pertama |
|---|---|---|
| `salah-call-biasa` (`call`, bukan `delegatecall`) | 2 dari 8 | saldo Ani lewat proxy seharusnya 5000000000000000000, ternyata 0 |
| `salah-fallback-tanpa-payable` | 4 dari 8 | setor lewat proxy gagal |
| `salah-fallback-ke-admin` | 2 dari 8 | setor lewat proxy gagal |
| `salah-slot-nol` | 0 dari 8 | setUp gagal: MulaiGagal(). Alamat logika menimpa `pemilik`. Dijelaskan di petunjuk 2 |
| `salah-slot-buatan-sendiri` | 7 dari 8 | SLOT_LOGIKA seharusnya 0x…, ternyata 0x00 |
| `salah-tanpa-cek-admin` | 7 dari 8 | Budi memanggil naikkan seharusnya ditolak, ternyata berhasil |
| `salah-tanpa-cek-kode` | 7 dari 8 | naikkan ke alamat tanpa kode seharusnya ditolak, ternyata berhasil |
| `salah-lupa-emit` | 7 dari 8 | naikkan seharusnya menerbitkan 1 event, ternyata 0 |
| `salah-v2-tetap-bergeser` | 6 dari 8 | totalSimpanan sesudah naik ke V2 seharusnya 12000000000000000000, ternyata 0 |
| `salah-v2-sebelum-mapping` | 6 dari 8 | saldo Ani sesudah naik ke V2 seharusnya 5000000000000000000, ternyata 0 |
| `salah-v2-bool-di-depan`, `salah-v2-tukar-lama` | 6 dari 8 | pemilik berubah sesudah naik ke V2 |

Rusak sesudah lulus: pindahkan `batasSetoran` dan `dijeda` ke atas `saldoDari`. **Cek hasil:** `testDataSelamatSesudahNaik` gagal dengan saldo Ani 0, padahal pemilik dan `totalSimpanan` masih benar. Uangnya masih ada di proxy, tetapi kodenya mencari di slot yang salah.

Batas yang perlu diakui: proxy ini tidak memisahkan admin dari pengguna, jadi fungsi `naikkan` di kontrak logika tidak akan pernah tercapai. Itulah bentrokan selector yang diselesaikan transparent proxy dan UUPS. Kode ini bahan belajar dan belum diaudit.

### Tantangan tanpa kerangka

1. Kosongkan kontrak `Proxy` di editor lab 3, lalu tulis ulang dari ingatan sampai 8 tes lulus.
2. Tanpa editor: `HypeJar` v3 dari modul 6 dipasang di belakang proxy itu, tanpa diubah. Apa yang dijawab `name()`, `asset()`, dan `KUNCI_MAKS()`?

Hasil terukur untuk nomor 2: `name()` dan `symbol()` kosong, karena constructor hanya mengisi storage kontrak logika. `asset()` tetap WHYPE dan `KUNCI_MAKS()` tetap 31.536.000, karena `immutable` dan `constant` tersimpan di kode. `setor()` dan `tarik()` tetap berjalan. Jawaban ditaruh di `<details>`.

## Visual

### Penelusur opcode (dibangun lead di `src/mesin/` dan `src/komponen/`)

Kode, opcode, stack, memory, storage, dan gas bergerak bersama. Satu klik memindahkan satu kartu.

**Tampilan:**

- Kiri: kode Solidity, bagian yang sedang berjalan disorot.
- Tengah: daftar kartu dan isi kartu yang aktif. Kartu lipatan bisa dibuka menjadi langkah aslinya.
- Kanan: stack (paling atas di atas), memory per 32 byte (hanya yang pernah dipakai), dan slot storage yang disentuh.
- Bawah: gas opcode, gas "menata stack", dan jumlah sejauh ini.
- Tombol: mundur, maju, ke awal, "semua langkah". Panah kiri dan kanan di keyboard juga jalan.
- Angka tampil hex. Desimalnya muncul di sebelahnya kalau di bawah 1.000.000. Alamat Ani, Budi, dan Citra diganti nama.

**Data per langkah**, dari event `step` di `@ethereumjs/evm`:

| Data | Asal | Hal yang mudah salah |
|---|---|---|
| nomor, `pc`, nama opcode | event, `opcode.name` | Nama sudah lengkap, misalnya `DUP1` |
| nilai `PUSH` | byte sesudah `pc` di kode | - |
| gas | `opcode.dynamicFee` | Sudah **total**, termasuk biaya dasar. Jangan dijumlah dengan `opcode.fee` |
| `depth`, pemilik storage (`address`), pemilik kode (`codeAddress`) | event | Saat `delegatecall`, keduanya berbeda. Tampilkan keduanya |
| stack, memory | event | Terbit **sebelum** opcode berjalan. Keadaan sesudahnya diambil dari langkah berikutnya di `depth` yang sama |
| slot, nilai lama dan baru | stack saat `SLOAD` dan `SSTORE` | - |
| dingin atau hangat | dari gasnya: `SLOAD` 2.100 atau 100. `SSTORE` 22.100, 20.000, 5.000, 2.900, 2.200, atau 100 | Jangan tanya daftar hangat. Slotnya sudah ditandai sebelum event terbit |
| letak di sumber | `sourceMap` milik `deployedBytecode`, satu entri per instruksi | Letak dihitung dalam **byte**, bukan karakter. `-1` berarti tanpa sumber |

Gas `DELEGATECALL` di event tidak memuat gas yang diteruskan. Jumlah gas semua langkah sama persis dengan gas hasil panggilan. Pakai kesamaan ini sebagai tes.

Dari solc dibutuhkan tambahan `evm.deployedBytecode` (`object`, `sourceMap`, `generatedSources`, `functionDebugData`).

**Aturan melipat.** Umum, tanpa daftar khusus per contoh. Drafnya di `kerja/src/lipat.ts`:

1. Semua langkah pembuka sebelum selector dibaca menjadi satu kartu, "Persiapan".
2. Fungsi pembantu buatan compiler menjadi satu kartu, dari masuk sampai kembali: "Baca argumen", "Tambah, lalu periksa luapan", "Susun jawaban". Dikenali dari `generatedSources` dan `functionDebugData.entryPoint`. Kode pembantu yang disisipkan optimizer langsung di tempatnya juga dilipat.
3. Opcode berikut masing-masing satu kartu: `CALLDATALOAD`, `CALLDATACOPY`, `SHR`, `LT`, `GT`, `EQ`, `ADD`, `SUB`, `MUL`, `DIV`, `MOD`, `AND`, `OR`, `MLOAD`, `MSTORE`, `KECCAK256`, `CALLER`, `TIMESTAMP`, `SLOAD`, `SSTORE`, `LOG`, `JUMPI`, `CALL`, `STATICCALL`, `DELEGATECALL`, `RETURNDATACOPY`, `RETURN`, `REVERT`, `STOP`.
4. `PUSH`, `DUP`, `SWAP`, `POP`, `JUMP`, `JUMPDEST`, dan `ISZERO` menempel di kartu sesudahnya sebagai "menata stack".

**Skenario dan hasil pasti:**

| Panggilan | Optimizer menyala: langkah, kartu, gas | Optimizer mati: langkah, kartu, gas |
|---|---|---|
| `Loket.tambah(7)`, `total` 0 | 94, 12, 22.419 | 187, 14, 22.711 |
| `Loket.tambah(5)`, sesudahnya | 94, 12, 5.319 | 187, 14, 5.611 |
| `Loket.total()`, 12 | 45, 11, 2.259 | 89, 11, 2.402 |
| `BukuSaldo.catat(7)`, Ani | 100, 14, 22.469 | 199, 20, 22.777 |
| `BukuSaldo.catat(5)`, Ani | 100, 14, 5.369 | 199, 20, 5.677 |
| `Peti.buka(5)`, tanpa sumber | 77, 18, 275, `Salah()` | 131, 23, 449 |
| `Peti.buka(331)`, tanpa sumber | 76, 17, 22.359 | 143, 24, 22.581 |
| `ProxyMini.isi(9)` | 84, 15, 27.076 | 147, 18, 27.278 |
| `ProxyMini.angka()`, 9 | 80, 20, 7.070 | 123, 21, 7.210 |

Kartu `Loket.tambah(7)`, optimizer menyala. Calldata `0x72149a0c` diikuti 7 dalam 32 byte. Stack ditulis dari bawah ke atas:

| # | Kartu | Gas | Yang terjadi |
|---|---|---|---|
| 1 | Persiapan | 63 | `0x80` ditulis ke memory `0x40`. HYPE dan data yang terlalu pendek ditolak |
| 2 | `CALLDATALOAD` | 5 | 32 byte pertama calldata masuk stack |
| 3 | `SHR` 0xe0 | 6 | Digeser 224 bit, tersisa `0x72149a0c` |
| 4 | `EQ` | 9 | Dibandingkan dengan `0x2ddbd13a` (`total()`). Hasil 0 |
| 5 | `JUMPI` | 13 | 0, jadi tidak melompat |
| 6 | `EQ` | 9 | Dibandingkan dengan `0x72149a0c`. Hasil 1 |
| 7 | `JUMPI` | 13 | Melompat ke `0x4d` |
| 8 | Baca argumen | 79 | 7 masuk stack |
| 9 | `SLOAD` slot 0 | 2.126 | Dingin. Hasil 0 |
| 10 | Tambah, lalu periksa luapan | 74 | 0 + 7 = 7 |
| 11 | `SSTORE` slot 0 | 20.007 | 0 menjadi 7. Slotnya sudah hangat, jadi 20.000 dan bukan 22.100 |
| 12 | `STOP` | 15 | Selesai |

Jumlahnya 22.419. Pada `tambah(5)`, hanya kartu 9 sampai 11 yang berubah: hasil 7, lalu 0xc, dan `SSTORE` menjadi 2.907.

Kartu 7 sampai 13 `BukuSaldo.catat(7)`: `CALLER` (Ani), `MSTORE` Ani di `0x00`, `MSTORE` 1 di `0x20`, `KECCAK256` 64 byte menghasilkan `0x6203dd68…6c38ec`, `SLOAD` di sana 0, tambah, `SSTORE` 7. Ini rumus mapping yang sama dengan lab 1, terlihat sedang dikerjakan.

Kartu `ProxyMini.isi(9)`: `SLOAD` slot `0x360894…` (2.103), `CALLDATACOPY` 36 byte, `DELEGATECALL` (2.613), lalu 8 kartu di `depth` 1 dengan kode milik `Pencatat` dan storage milik `ProxyMini`, `SSTORE` slot 0 (22.103), kembali, `RETURNDATACOPY`, `JUMPI`, `RETURN`. Saat masuk `depth` 1, warna panel kode berganti dan panel storage **tidak** berganti.

**Tebakan di dalam Penelusur**, terlihat sebelum tombol maju: sebelum kartu 9, "berapa isi slot 0?". Sebelum kartu 11 pada panggilan kedua, "lebih mahal, sama, atau lebih murah daripada tadi?". Pada `ProxyMini`, sebelum `SSTORE`: "slot 0 milik siapa yang berubah?".

### PetaSlot (visual kecil)

Pelajar menyeret atau menaikkan dan menurunkan lima variabel, lalu melihat slotnya terisi. Alternatif keyboard: tombol naik dan turun.

- Variabel: `bool aktif`, `uint256 saldo`, `address pemilik`, `uint256 target`, `uint64 bukaPada`.
- Aturan: isi dari kanan. Kalau tidak muat, pindah ke slot berikutnya. Hanya untuk tipe sederhana.
- Tampilan: slot sebagai baris 32 kotak, byte kosong diarsir, jumlah slot, dan biaya mengisi pertama kali (jumlah slot x 22.100).

| Urutan | Slot | Gas mengisi kelimanya, terukur |
|---|---|---|
| Awal: aktif, saldo, pemilik, target, bukaPada | 5 | 110.845 |
| aktif, pemilik, saldo, bukaPada, target | 4 | 88.995 |
| saldo, target, pemilik, bukaPada, aktif | 3 | 67.147 |

Dari 120 urutan, 36 memakai 3 slot, 72 memakai 4, dan 12 memakai 5. Tantangan: temukan salah satu yang memakai 3 slot. Logikanya di `kerja/src/petaSlot.ts`, 3 baris, dan cocok dengan `storageLayout` solc untuk semua 120 urutan. Pakai tes yang sama.

### Penyederhanaan yang perlu disebut di pelajaran

- Gas di Penelusur dan Penjelajah adalah gas eksekusi. Biaya dasar 21.000, biaya calldata, dan pengembalian gas tidak dihitung.
- Setiap panggilan dianggap satu transaksi, jadi semua slot mulai dingin.
- Kartu melipat puluhan langkah. Tombol "semua langkah" menunjukkan aslinya.
- Alamat contoh dan kontrak contoh pendek. Kontrak sungguhan punya ribuan opcode, tetapi polanya sama.

## Kuis

Semua kuis ditaruh sebelum penjelasannya. Alasan ditulis miring.

**1. Kontrak menerima 4 byte selector yang tidak dikenalnya, dan tidak punya `fallback`. Apa yang terjadi?**
- Revert. (benar) *Tidak ada satu pun `EQ` yang cocok, jadi kodenya sampai di `REVERT`.*
- Tidak terjadi apa-apa, dan panggilannya berhasil. *Ini terjadi kalau alamatnya tidak punya kode sama sekali. Kontrak buatan solc selalu menutup jalur itu dengan revert.*
- Fungsi pertama yang dijalankan. *Tidak ada fungsi bawaan. Urutan fungsi hanya memengaruhi gas.*

**2. `mapping saldo` ada di slot 2. Di mana saldo Ani?**
- Di slot 2, bersama saldo semua orang. *Satu slot hanya 32 byte. Slot 2 sendiri selalu berisi 0.*
- Di slot hasil hash dari alamat Ani dan angka 2. (benar) *Setiap kunci mendapat slot sendiri yang letaknya tersebar.*
- Di slot 2 + alamat Ani. *Letak array memang memakai penjumlahan, tetapi dari hash nomor slotnya. Mapping mencampur kunci ke dalam hash.*

**3. `uint8` lebih kecil daripada `uint256`. Mana yang lebih murah untuk penghitung `for`?**
- `uint8`. *Penghitung ada di stack, dan setiap isi stack 32 byte. Compiler justru menambah perintah untuk menjaga nilainya tetap 8 bit.*
- `uint256`. (benar) *Terukur 1.514 lawan 2.390 gas untuk 10 putaran. Tipe kecil baru menghemat kalau berbagi slot storage.*
- Sama saja. *Hampir benar untuk satu nilai di storage, tetapi tidak untuk hitungan di stack.*

**4. Sebuah fungsi menulis `total` dari 5 ke 6. Besok dipanggil lagi, dari 6 ke 7. Berapa kira-kira biaya tulis yang kedua?**
- Hampir gratis, karena slotnya sudah hangat. *Hangat hanya berlaku sampai transaksinya selesai.*
- Sekitar 5.000. (benar) *2.100 untuk menyentuh slot dingin dan 2.900 untuk mengubahnya.*
- Sekitar 22.000. *Itu harga mengisi slot yang tadinya 0.*

**5. `contract Bawah is Kiri, Kanan`. `Bawah.jalan()` memanggil `super.jalan()`. Siapa yang berjalan berikutnya?**
- `Kiri`, seperti di Python. *Di Python benar. Solidity membaca daftar induk dari kanan.*
- `Kanan`. (benar) *Yang ditulis paling kanan dianggap paling turunan. Sesudahnya `Kiri`, lalu `Dasar`.*
- `Dasar`, karena ia induk keduanya. *`Dasar` paling akhir, dan hanya sekali.*

**6. Budi memanggil proxy, dan proxy memakai `delegatecall` ke kontrak logika. Di dalam kode logika, apa isi `msg.sender` dan `address(this)`?**
- Proxy dan kontrak logika. *Begitu kalau memakai `call`.*
- Budi dan proxy. (benar) *Hanya kodenya yang dipinjam. Pemanggil, HYPE, dan storage tetap milik panggilan ke proxy.*
- Budi dan kontrak logika. *Kalau `address(this)` kontrak logika, HYPE setoran akan ada di sana. Di lab 3 HYPE ada di proxy.*

**7. V2 mengganti nama `totalSimpanan` menjadi `total`, tanpa mengubah tipe dan urutannya. Aman?**
- Aman untuk datanya. (benar) *Kode yang sudah di-compile hanya mengenal nomor slot. Yang berubah adalah nama fungsi bacanya, jadi pemanggil lama bisa rusak.*
- Tidak, datanya hilang. *Itu terjadi kalau urutan atau tipenya berubah.*
- Tidak bisa di-compile. *Compiler tidak tahu ada V1.*

**8. Kenapa kontrak logika di belakang proxy tidak bisa mengandalkan constructor?**
- Constructor tidak boleh ada di kontrak logika. *Boleh, dan sering dipakai untuk mengunci kontrak logikanya sendiri.*
- Constructor hanya mengisi storage kontrak logika. (benar) *Proxy punya storage sendiri. Karena itu ada `mulai`, yang dipanggil lewat proxy dan hanya berhasil sekali.*
- Constructor terlalu mahal. *Biayanya bukan alasannya.*

Kuis 7 dan 8 ditaruh sesudah lab 3, sebagai pengecekan.

## Wawancara

1. **"Apa yang terjadi saat `saldo[msg.sender] += msg.value` dijalankan?"** Poin: alamat dan nomor slot di-hash menjadi letak slot. `SLOAD` 2.100 kalau dingin. Penjumlahan dengan pemeriksaan luapan. `SSTORE` 20.000 kalau tadinya 0, atau 2.900.
2. **"Bagaimana kamu membaca variabel `private` di kontrak orang?"** Poin: `eth_getStorageAt`. Nomor slot dari urutan deklarasi dan warisan, termasuk packing. Rumus mapping dan array. Kesimpulan: jangan menyimpan rahasia di chain.
3. **"Fungsi ini mahal. Apa yang kamu lakukan?"** Poin: ukur dulu, dengan setelan compiler yang sama dengan deploy. Cari penulisan slot, terutama dari 0. Lalu pembacaan dan penulisan berulang di dalam putaran. Tes perilaku harus tetap lulus. Sebutkan satu mitos dan angkanya.
4. **"Apa bedanya `call` dan `delegatecall`, dan apa bahayanya?"** Poin: konteks, `msg.sender`, storage menurut nomor slot. Tabrakan tanpa revert. Alamat tanpa kode dianggap berhasil. Kode yang dipinjam bisa mengubah apa pun.
5. **"Apa yang kamu periksa sebelum menyetujui upgrade?"** Poin: bandingkan tata letak storage lama dan baru, termasuk urutan induk. Initializer sudah dipakai dan logika terkunci. Siapa yang memegang hak upgrade. Coba upgrade dengan data lama sebelum dipasang. Bentrokan selector.

## Permintaan ke lead

1. **Perbaiki bug gas di `src/mesin/evm.ts`.** `SimpleStateManager.originalStorageCache` tidak pernah dikosongkan antar transaksi, jadi `SSTORE` di transaksi kedua dan seterusnya terlalu murah. Terukur untuk `set(1)`, `set(2)`, `set(2)`, `set(0)`, `set(5)`: sekarang 22.492, **2.592**, 2.592, **2.592**, 22.492. Yang benar 22.492, **5.392**, 2.592, **5.392**, 22.492. Perbaikannya satu baris sesudah `journal.cleanup()`: `(this.evm.stateManager as SimpleStateManager).originalStorageCache.clear()`. Angka gas di Penjelajah semua modul ikut berubah. Saya mencari di `pelajaran.mdx` modul lain dan tidak menemukan angka yang bergantung padanya.
2. **Opsi optimizer di `compile`** (`runs: 200`), dengan bawaan tetap mati.
3. **Keluaran `evm.deployedBytecode`** untuk Penelusur.
4. **Komponen Penelusur** sesuai spesifikasi di atas, dengan: daftar panggilan berurutan yang mempertahankan storage, beberapa kontrak dalam satu contoh, argumen yang bisa diubah, dan pilihan `tanpaSumber` untuk `Peti`.
5. **Komponen PetaSlot**, oleh pembuat-visual.
6. Tidak dibutuhkan: folder `proxy` OpenZeppelin, cheatcode baru, atau dependency baru.

### Keputusan

| Pertanyaan | Saran |
|---|---|
| Optimizer di Penelusur menyala atau mati? | Menyala. Langkahnya setengah (94 lawan 187) dan mirip kontrak yang di-deploy orang. Lab dan Penjelajah tetap mati, dan bedanya disebut satu kalimat |
| PetaSlot perlu? | Ya. Kecil, dan packing sulit dibayangkan dari teks |
| Latihan `Peti` tanpa sumber? | Ya. Satu-satunya latihan membaca bytecode, dan hanya butuh satu pilihan tambahan di Penelusur |
| Tiga lab terlalu banyak? | Tidak. Kalau harus dikurangi, lab 2 yang paling mudah dipersingkat |

### Belum pasti

- Penyebab selisih 165 gas di `eth_estimateGas` untuk transaksi dengan data. Pelajaran tidak bergantung padanya.
- Halaman resmi USD₮0 tidak dipakai. `docs.usdt0.to` mengalihkan ke domain lain, jadi alamatnya diambil dari `spotMeta` Hyperliquid. Alamat logikanya bisa berubah kalau USD₮0 di-upgrade. Tulis tanggalnya di pelajaran.
- Penelusur baru diuji sebagai draf di Node, belum di browser.
