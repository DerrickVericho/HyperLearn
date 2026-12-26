# Brief: Token dan komposisi

Semua kode Solidity di bawah sudah di-compile dengan solc 0.8.39 (target Cancun) dan OpenZeppelin 5.6.1, lalu dijalankan di salinan `src/mesin/` tanpa perubahan. Contoh Python sudah dijalankan.

Draf lengkap (kode awal, solusi, tes, jawaban salah, jawaban benar alternatif, kontrak contoh, model visual, dan laporan hasil):
`C:\Users\asus\AppData\Local\Temp\claude\s\539168599859\scratchpad\penulis-06-r3v9\`

Untuk menjalankan ulang ujiannya, buat junction `kerja\node_modules` ke `node_modules` proyek, lalu jalankan `node node_modules/vitest/vitest.mjs run` di folder `kerja`.

## Tujuan

Setelah modul ini, pelajar bisa:

1. Menulis `transfer`, `approve`, dan `transferFrom` dari nol, dan menjelaskan kenapa sebuah kontrak tidak bisa menerima pembayaran token lewat `transfer` saja.
2. Menjelaskan siapa yang bisa mengambil token setelah `approve`, sampai kapan, dan kenapa izin tanpa batas berbahaya.
3. Membuat kontrak turunan dengan `is`, constructor induk, `override`, dan `super`, lalu menebak hasil panggilannya.
4. Membuka kode OpenZeppelin, menemukan fungsi yang boleh ditimpa, dan menaruh satu aturan di `_update` sehingga berlaku untuk cetak, pindah, dan bakar.
5. Memakai `SafeERC20`, dan menyebutkan dua jenis token yang membuat panggilan biasa salah.
6. Menghitung share dari setoran, dan menyebutkan ke arah mana setiap pembulatan berpihak.
7. Menjelaskan serangan inflasi dengan angka, dan membandingkan akibatnya dengan dan tanpa share virtual.
8. Membuat vault ERC-4626 yang `maxWithdraw` dan `maxRedeem`-nya jujur saat dana terkunci.

Hasil nyatanya `HypeJar` v3, vault ERC-4626 dengan aset WHYPE. Penabung memegang share yang bisa dipindahkan.

Di luar cakupan, dan ke mana ditunda:

| Topik | Modul |
|---|---|
| Fuzz dan invariant untuk vault | 8 |
| Hak akses (`Ownable`, `AccessControl`), jeda di vault standar, token yang memotong biaya saat transfer, saldo yang berubah sendiri, balapan saat mengganti `approve`, read-only reentrancy | 9 |
| Perlindungan slippage untuk penyetor, sumber yield sungguhan | 10, 16 |
| `permit` dan izin lewat tanda tangan | 15 |
| Urutan linearisasi untuk warisan bercabang | 7. Di sini cukup: `ERC4626` sudah menjadi turunan `ERC20` |

## Fakta

| Fakta | Sumber | Dicek |
|---|---|---|
| ERC-20 menetapkan `totalSupply`, `balanceOf`, `transfer`, `transferFrom`, `approve`, `allowance`, serta event `Transfer` dan `Approval`. `name`, `symbol`, dan `decimals` opsional | https://eips.ethereum.org/EIPS/eip-20 | 2026-12-26 |
| `approve` yang dipanggil lagi menimpa izin lama, tidak menambahnya | https://eips.ethereum.org/EIPS/eip-20 | 2026-12-26 |
| `transferFrom` dibuat supaya kontrak bisa memindahkan token atas nama pemiliknya, setelah pemilik memberi izin | https://eips.ethereum.org/EIPS/eip-20 | 2026-12-26 |
| Transfer bernilai 0 wajib diperlakukan sebagai transfer biasa dan menerbitkan `Transfer`. Token baru sebaiknya menerbitkan `Transfer` dari alamat nol | https://eips.ethereum.org/EIPS/eip-20 | 2026-12-26 |
| WHYPE tidak mengurangi izin yang nilainya `type(uint256).max`. Izin biasa berkurang: 3 dipakai 2 menjadi 1 | Diuji dengan bytecode mainnet di simulator | 2026-12-26 |
| ERC20 milik OpenZeppelin juga tidak mengurangi izin `type(uint256).max` | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/token/ERC20/ERC20.sol | 2026-12-26 |
| Izin tanpa batas dipakai di jaringan: 1 dari 19 event `Approval` WHYPE dalam 200 blok sampai blok 54871426 bernilai maksimum. Sampelnya kecil, jangan ditulis sebagai persentase umum | API `eth_getLogs` di https://rpc.hyperliquid.xyz/evm | 2026-12-26 |
| Mengirim WHYPE langsung ke `HypeJar` tidak menjalankan kodenya: aset bertambah 5, share tetap 0 | Diuji di simulator | 2026-12-26 |
| Versi OpenZeppelin yang dipakai: 5.6.1, juga yang bertanda `latest` di npm saat dicek | https://registry.npmjs.org/@openzeppelin/contracts | 2026-12-26 |
| Mulai v5, `_beforeTokenTransfer` dan `_afterTokenTransfer` dihapus. Penyesuaian dilakukan dengan menimpa `_update`, dan `_transfer`, `_mint`, `_burn` tidak lagi `virtual`. Banyak tutorial lama memakai cara v4 | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/CHANGELOG.md | 2026-12-26 |
| `_update` dilewati transfer, cetak (`from` alamat nol), dan bakar (`to` alamat nol) | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/token/ERC20/ERC20.sol | 2026-12-26 |
| `ERC20` dan `ERC4626` milik OpenZeppelin berupa `abstract contract` | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/token/ERC20/extensions/ERC4626.sol | 2026-12-26 |
| Fungsi hanya bisa ditimpa kalau induknya `virtual`, dan penimpanya wajib menulis `override` | https://docs.soliditylang.org/en/v0.8.39/contracts.html#function-overriding | 2026-12-26 |
| Kontrak turunan di-deploy sebagai satu kontrak di satu alamat. Kode induk ikut disalin ke dalamnya | https://docs.soliditylang.org/en/v0.8.39/contracts.html#inheritance | 2026-12-26 |
| Argumen constructor induk wajib diberikan, atau kontraknya ditandai `abstract` | https://docs.soliditylang.org/en/v0.8.39/contracts.html#arguments-for-base-constructors | 2026-12-26 |
| Dua state variable dengan nama sama di induk dan anak adalah error, selama yang di induk terlihat | https://docs.soliditylang.org/en/v0.8.39/contracts.html#inheritance | 2026-12-26 |
| `immutable` diisi saat deploy, lalu tetap | https://docs.soliditylang.org/en/v0.8.39/contracts.html#immutable | 2026-12-26 |
| `using L for T` menempelkan fungsi library ke sebuah tipe | https://docs.soliditylang.org/en/v0.8.39/contracts.html#using-for | 2026-12-26 |
| USDT di Ethereum tidak mengembalikan apa pun dari `transfer`: `eth_call` dengan jumlah 0 menjawab `0x`. WETH menjawab `true` | API `eth_call` di https://ethereum-rpc.publicnode.com | 2026-12-26 |
| `SafeERC20` revert kalau token menjawab `false`, dan menerima token tanpa jawaban asalkan alamatnya punya kode | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/token/ERC20/utils/SafeERC20.sol | 2026-12-26 |
| Compiler tidak memberi peringatan kalau `bool` dari `token.transfer(...)` diabaikan. Peringatan hanya ada untuk `call` | Diuji dengan solc 0.8.39 | 2026-12-26 |
| ERC-4626 mensyaratkan aset dan share sama-sama ERC-20 | https://eips.ethereum.org/EIPS/eip-4626 | 2026-12-26 |
| Pembulatan harus berpihak ke vault: share yang diberikan dan aset yang dibayarkan dibulatkan ke bawah, share yang dibakar dan aset yang diminta dibulatkan ke atas | https://eips.ethereum.org/EIPS/eip-4626 | 2026-12-26 |
| `maxWithdraw` dan `maxRedeem` wajib menjawab 0 kalau penarikan sedang tidak bisa, walau hanya sementara. Keduanya tidak boleh revert | https://eips.ethereum.org/EIPS/eip-4626 | 2026-12-26 |
| `previewWithdraw` dan `previewRedeem` tidak memperhitungkan batas itu | https://eips.ethereum.org/EIPS/eip-4626 | 2026-12-26 |
| Di OpenZeppelin 5.6.1, `maxWithdraw` dihitung dari `maxRedeem`. Menimpa `maxRedeem` saja sudah cukup, sebaliknya tidak | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/token/ERC20/extensions/ERC4626.sol | 2026-12-26 |
| OpenZeppelin menambahkan `10 ** _decimalsOffset()` share virtual dan 1 satuan aset virtual ke hitungan. Offset bawaannya 0 | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/token/ERC20/extensions/ERC4626.sol | 2026-12-26 |
| Dengan offset 0, serangan inflasi tidak menguntungkan penyerang, tetapi korban tetap bisa rugi. Offset lebih besar membuat serangan jauh lebih mahal | https://docs.openzeppelin.com/contracts/5.x/erc4626 dan Diuji di simulator | 2026-12-26 |
| `deposit` bawaan OpenZeppelin tidak menolak setoran yang menghasilkan 0 share | Diuji di simulator. Kode: https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/token/ERC20/extensions/ERC4626.sol | 2026-12-26 |
| `decimals()` vault adalah desimal aset ditambah offset. `HypeJar` v3 menjawab 21 | Diuji di simulator | 2026-12-26 |
| `withdraw` WHYPE hanya memberi 2.300 gas kepada penerima. `receive()` di v3 cukup murah untuk itu | Diuji dengan bytecode mainnet di simulator | 2026-12-26 |
| Bytecode deploy `HypeJar` v3 tanpa optimizer 11.931 byte, di bawah batas kontrak | Diuji dengan solc 0.8.39 | 2026-12-26 |

## Alur pelajaran

| Bagian | Isi | Interaksi |
|---|---|---|
| 1. Token dan izin | ERC-20 sebagai kesepakatan nama, kenapa kontrak tidak tahu ada `transfer`, `approve` dan `transferFrom`, izin yang tertinggal | Kuis 1, Penjelajah `KoinContoh`, kuis 2, lalu **lab 1** |
| 2. Meminjam kode orang | `is`, constructor induk, `virtual`, `override`, `super`, `abstract`. Membuka `ERC20.sol`. `_update` | Kode berdampingan, kuis 3, Penjelajah `KoinBerbatas` |
| 3. Token yang tidak patuh | Tidak menjawab, menjawab `false`, `library`, `using ... for`, `SafeERC20`, `immutable` | Kuis 4, lalu **lab 2** |
| 4. Share dan aset | Kenapa 1 banding 1 tidak cukup, harga share, arah pembulatan, ERC-4626, penyetor pertama | Kuis 5, kuis 6, lalu visual skenario 1 dan 2. Semua tebakan ada di atas komponennya |
| 5. HypeJar v3 | Yang berubah dari v2, batas yang jujur | Kuis 7, **lab 3**, Penjelajah `HypeJar` v3, wawancara |

Pembuka: di modul 5, saldo di `HypeJar` hanya angka milik `HypeJar`. Kontrak lain tidak bisa memakainya. Setelah saldo itu menjadi token, wallet, bursa, dan vault lain langsung mengerti, karena nama fungsinya sudah disepakati. Itu arti "komposisi".

Tulis eksplisit di bagian 4: share naik di modul ini karena ada orang yang memberi hadiah. Tidak ada mesin penghasil uang di dalam vault, dan kita tidak menjanjikan apa pun. Sumber hasil sungguhan membawa risiko sendiri (modul 10 dan 16).

### Sintaks yang harus sudah muncul sebelum lab

| Lab | Sintaks | Diperkenalkan lewat |
|---|---|---|
| 1 | `mapping(address => mapping(uint256 => bool))`, `peta[a][b]` | Cuplikan `Pemilihan` |
| 1 | `returns (bool)` dengan `return true`. Tanpa `return`, hasilnya `false` | Kalimat di bagian 1, ulangan modul 4 |
| 1 | `type(uint256).max` | Kalimat di bagian izin tanpa batas. Lab tidak membutuhkannya |
| 2 | `import {X} from "..."` | `KoinContoh`, dijelaskan penuh di bagian 2 |
| 2 | `contract B is A`, `constructor(...) A(...)` | `SapaanMalam` |
| 2 | `virtual`, `override`, `super.f(...)` | `SapaanMalam` dan `KoinBerbatas` |
| 2 | `_mint`, `_burn`, `_update(address from, address to, uint256 value) internal override` | `KoinBerbatas` |
| 2 | Alamat nol sebagai asal cetak dan tujuan bakar, `address(0)` | `KoinBerbatas` |
| 2 | `library`, `using L for T`, `immutable` | Cuplikan `Toko` |
| 2 | `IERC20 public immutable aset`, tipe interface sebagai alamat token | Ulangan `IWHYPE` dari modul 5, satu kalimat |
| 3 | `interface IWHYPE is IERC20` | Kalimat di bagian 5: interface juga bisa mewarisi |
| 3 | `ERC20(...) ERC4626(...)` di satu constructor | Cuplikan awal vault. Sudah tertulis di kode awal lab |
| 3 | `previewDeposit`, `withdraw(assets, receiver, owner)`, `maxRedeem(owner)`, `_decimalsOffset()` | Tabel fungsi ERC-4626 di bagian 4 dan 5 |
| 3 | `internal pure override returns (uint8)` | Kalimat di bagian 4: `uint8` menampung 0 sampai 255, dan `view` boleh ditimpa `pure` |

Cuplikan untuk bagian 1 dan 3:

```solidity
contract Pemilihan {
    mapping(address pemilih => mapping(uint256 nomor => bool)) public sudahMemilih;

    function pilih(uint256 nomor) external {
        sudahMemilih[msg.sender][nomor] = true;
    }
}
```

```solidity
library Persen {
    function bagian(uint256 jumlah, uint256 bps) internal pure returns (uint256) {
        return jumlah * bps / 10_000;
    }
}

contract Toko {
    using Persen for uint256;

    address public immutable penjual;

    constructor() {
        penjual = msg.sender;
    }

    function biaya(uint256 harga) external pure returns (uint256) {
        return harga.bagian(50); // sama dengan Persen.bagian(harga, 50)
    }
}
```

`biaya(10000)` menghasilkan 50.

Warisan, berdampingan. Keduanya menghasilkan `Halo, Ani. Selamat malam.`

<div class="berdampingan">

```python
class Sapaan:
    def __init__(self, nama):
        self.nama = nama

    def teks(self):
        return "Halo, " + self.nama


class SapaanMalam(Sapaan):
    def __init__(self, nama):
        super().__init__(nama)

    def teks(self):
        return super().teks() + ". Selamat malam."
```

```solidity
contract Sapaan {
    string public nama;

    constructor(string memory nama_) {
        nama = nama_;
    }

    function teks() public view virtual returns (string memory) {
        return string.concat("Halo, ", nama);
    }
}

contract SapaanMalam is Sapaan {
    constructor(string memory nama_) Sapaan(nama_) {}

    function teks() public view override returns (string memory) {
        return string.concat(super.teks(), ". Selamat malam.");
    }
}
```

</div>

### Membaca kode OpenZeppelin

Bagian 2 mengajak pelajar membuka `ERC20.sol` dan menjawab tiga pertanyaan sebelum menulis apa pun. Tampilkan hanya cuplikan pendek, dengan tautan ke file aslinya:

1. Fungsi mana yang bertanda `virtual`? Hanya itu yang boleh ditimpa.
2. `transfer`, `transferFrom`, `_mint`, dan `_burn` akhirnya memanggil apa? Jawabannya `_update`.
3. Apa yang `private`? `_balances` tidak bisa disentuh turunan, jadi saldo hanya bisa diubah lewat pintu yang disediakan.

Bandingkan dengan lab 1: `_pindah` buatan pelajar berperan sama seperti `_update`.

### Perbandingan dengan Python, dan batasnya

| Python | Solidity | Di mana menyesatkan |
|---|---|---|
| `class B(A)` | `contract B is A` | Tidak ada objek induk yang terpisah. Kode induk disalin ke satu kontrak di satu alamat, dan tidak berubah kalau pustakanya diperbarui |
| Semua method bisa ditimpa | `virtual` dan `override` | Di Solidity, induk harus mengizinkan lebih dulu, dan penimpa harus mengaku. Salah ketik nama fungsi menjadi error, bukan method baru yang diam-diam tidak terpakai |
| `super().f()` | `super.f()` | Sama-sama mengikuti urutan warisan. Constructor induk tidak dipanggil lewat `super`, tetapi ditulis di kepala constructor |
| `_nama` hanya kebiasaan | `private`, `internal` | Dipaksa compiler. Turunan tidak bisa membaca `_balances`. Tetap bukan rahasia, karena storage bisa dibaca siapa pun (modul 4) |
| `abc.ABC` | `abstract contract` | Sama-sama tidak bisa dibuat langsung. Di Solidity ketahuan saat compile, dan kontrak tanpa fungsi kosong pun boleh `abstract` |
| `from paket import X` | `import {X} from "..."` | Kode yang diimpor ikut di-deploy bersama kontrakmu. Tidak ada `pip install --upgrade` untuk kontrak yang sudah jalan |
| Fungsi pembantu di modul terpisah | `library` dengan `using for` | `harga.bagian(50)` terlihat seperti method, padahal fungsi biasa dengan `harga` sebagai argumen pertama |
| Token API dengan scope dan masa berlaku | `approve` | Izin ERC-20 tidak punya masa berlaku. Ia tetap ada sampai dipakai habis atau ditimpa |
| `response.json()["ok"]` yang lupa dicek | `bool` dari `transfer` | Compiler diam saja. Kesalahannya baru terlihat saat uangnya dihitung |
| `Decimal`, `round()` | Pembagian bilangan bulat | Tidak ada pembulatan ke terdekat. Setiap pembagian harus memilih siapa yang menanggung sisanya |

### Pesan compiler untuk bagian "rusak"

| Kode | Pesan solc 0.8.39 |
|---|---|
| Menulis `_update` tanpa `override` | `Overriding function is missing "override" specifier.` |
| Menimpa `_mint` | `Trying to override non-virtual function. Did you forget to add "virtual"?` |
| Menimpa `_beforeTokenTransfer` dari tutorial v4 | `Function has override specified but does not override anything.` |
| `constructor() {}` tanpa argumen `ERC20` | `No arguments passed to the base constructor. Specify the arguments or mark "A" as abstract.` |
| `new ERC20("a", "b")` | `Cannot instantiate an abstract contract.` |
| Membaca `_balances` dari turunan | `Undeclared identifier.` |
| `token.safeTransfer(...)` tanpa `using` | `Member "safeTransfer" not found or not visible after argument-dependent lookup in contract IERC20.` |
| Mengubah `immutable` di fungsi biasa | `Cannot write to immutable here: Immutable variables can only be initialized inline or assigned directly in the constructor.` |
| `returns (bool)` tanpa `return` | Peringatan: `Unnamed return variable can remain unassigned.` Tetap di-compile dan menghasilkan `false`. Tidak muncul kalau isi fungsinya kosong |
| `token.transfer(a, 1);` tanpa menampung hasil | Tidak ada pesan apa pun |

## HypeJar v3

Bentuk akhir setelah lab 3. Lulus semua tes, tanpa peringatan compiler.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC4626, ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";

/// WHYPE adalah ERC-20 dengan dua fungsi tambahan: membungkus dan membuka bungkus HYPE.
interface IWHYPE is IERC20 {
    function deposit() external payable;
    function withdraw(uint256 wad) external;
}

/// Celengan bersama. Penabung memegang share, dan nilai share ikut naik kalau isi celengan bertambah.
contract HypeJar is ERC4626 {
    uint256 public constant KUNCI_MAKS = 365 days;
    IWHYPE public constant WHYPE = IWHYPE(0x5555555555555555555555555555555555555555);

    mapping(address penabung => uint256) public bukaPada;

    event Dikunci(address indexed penabung, uint256 bukaPada);

    error JumlahNol();
    error KirimGagal(address penerima, uint256 jumlah);
    error MasihTerkunci(uint256 bukaPada);
    error KunciTerlaluLama(uint256 maksimum, uint256 diminta);

    constructor() ERC20("HypeJar Share", "sJAR") ERC4626(WHYPE) {}

    /// HYPE dari WHYPE adalah hasil membuka bungkus. HYPE dari siapa pun selain itu adalah setoran.
    receive() external payable {
        if (msg.sender != address(WHYPE)) _setor();
    }

    /// Menyetor HYPE. Dibungkus menjadi WHYPE, lalu pemanggil mendapat share.
    function setor() external payable {
        _setor();
    }

    /// Menarik sejumlah HYPE dengan membakar share secukupnya.
    function tarik(uint256 jumlah) external {
        withdraw(jumlah, address(this), msg.sender);
        WHYPE.withdraw(jumlah);
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        if (!ok) revert KirimGagal(msg.sender, jumlah);
    }

    /// Menambah isi celengan tanpa mendapat share. Nilainya terbagi ke semua pemegang share.
    function beriHadiah() external payable {
        WHYPE.deposit{value: msg.value}();
    }

    /// Mengunci share pemanggil selama `lama` detik dari sekarang. Bisa diperpanjang, tidak bisa dipersingkat.
    function kunci(uint256 lama) external {
        if (lama > KUNCI_MAKS) revert KunciTerlaluLama(KUNCI_MAKS, lama);
        uint256 waktuBuka = block.timestamp + lama;
        if (waktuBuka < bukaPada[msg.sender]) revert MasihTerkunci(bukaPada[msg.sender]);
        bukaPada[msg.sender] = waktuBuka;
        emit Dikunci(msg.sender, waktuBuka);
    }

    /// Nilai share milik penabung dalam WHYPE, dibulatkan ke bawah.
    function saldoDari(address penabung) external view returns (uint256) {
        return convertToAssets(balanceOf(penabung));
    }

    /// Share yang bisa ditebus penabung sekarang. maxWithdraw milik OpenZeppelin dihitung dari sini.
    function maxRedeem(address owner) public view override returns (uint256) {
        if (block.timestamp < bukaPada[owner]) return 0;
        return super.maxRedeem(owner);
    }

    function _setor() internal {
        uint256 share = previewDeposit(msg.value);
        if (share == 0) revert JumlahNol();
        WHYPE.deposit{value: msg.value}();
        _mint(msg.sender, share);
        emit Deposit(msg.sender, msg.sender, msg.value, share);
    }

    /// 1 wei WHYPE pertama menjadi 1.000 share, supaya pembulatan sulit dimanfaatkan.
    function _decimalsOffset() internal pure override returns (uint8) {
        return 3;
    }

    /// Dilewati setiap kali share dicetak, dipindahkan, atau dibakar.
    function _update(address from, address to, uint256 value) internal override {
        if (block.timestamp < bukaPada[from]) revert MasihTerkunci(bukaPada[from]);
        super._update(from, to, value);
    }
}
```

### Kenapa bentuknya begini

- **Aturan kunci tetap satu baris.** `_update` dilewati `transfer`, `transferFrom`, `withdraw`, `redeem`, dan `tarik`. Ini pelajaran modul 5, "aturan ditaruh di fungsi yang dilewati semua pintu", dipakai di kode orang lain.
- **`from` tidak perlu dibandingkan dengan alamat nol.** Saat mencetak share, `from` adalah alamat nol. Tidak ada yang bisa memanggil `kunci` dari sana, jadi `bukaPada` untuknya selalu 0.
- **Hanya `maxRedeem` yang ditimpa.** Di OpenZeppelin 5.6.1, `maxWithdraw` dihitung darinya. Ini hasil membaca kodenya, bukan menebak.
- **Kunci diperiksa di dua tempat, dengan tugas berbeda.** `_update` menegakkan aturan. `maxRedeem` memberi tahu kontrak lain sebelum mereka mencoba. Akibatnya, `tarik` saat terkunci ditolak lebih dulu dengan `ERC4626ExceededMaxWithdraw(..., 0)`, sedangkan `transfer` ditolak dengan `MasihTerkunci`.
- **Share dihitung sebelum HYPE dibungkus.** Sesudah dibungkus, isi vault sudah memuat setoran itu, dan penyetor membeli share dengan harga yang ia naikkan sendiri.
- **`share == 0` menutup dua kasus.** Setoran 0 dan setoran yang terlalu kecil untuk satu share sama-sama ditolak. `deposit` standar tidak punya penjaga ini.
- **`tarik` memakai `withdraw` milik OpenZeppelin.** Pemeriksaan batas, pembulatan, dan pembakaran share tidak ditulis ulang. WHYPE-nya dikirim dari `HypeJar` ke `HypeJar` sendiri, lalu dibuka. Di event `Withdraw`, `receiver` menjadi alamat `HypeJar`.
- **Offset 3.** Contoh di docs OpenZeppelin juga memakai 3. Share punya 21 desimal, sehingga 1 HYPE pertama menjadi 1.000 kali lebih banyak satuan share.
- **`beriHadiah` ada supaya harga share bisa naik di Penjelajah.** Mengirim WHYPE langsung berakibat sama. Fungsi ini tidak memberi pemanggilnya apa pun.

### Yang berubah dari v2

| v2 | v3 |
|---|---|
| Saldo di struct | Share ERC-20, nilainya lewat `saldoDari` |
| `Disetor`, `Ditarik` | `Deposit`, `Withdraw`, dan `Transfer` standar |
| `tarikSebagaiWhype` | `withdraw(assets, receiver, owner)` standar |
| `receive()` selalu setoran | Membedakan WHYPE dari pengirim lain |
| Kunci di `_catatPenarikan` | Kunci di `_update` |
| `SaldoKurang` | Error milik OpenZeppelin |
| `dijeda`, `pemilik` | Dilepas. Di vault standar, jeda berarti `maxDeposit` dan `maxMint` juga harus 0. Dibahas bersama hak akses di modul 9. Vault ini tidak punya admin |
| `daftarPenabung` | Dilepas. Share bisa berpindah kapan saja, jadi daftar itu tidak lagi menunjukkan siapa pemegangnya. Dari luar chain, daftar pemegang disusun dari event `Transfer` |
| `target`, `progresBps` | Dilepas supaya lab tetap fokus. Tidak ada hal baru yang diajarkan keduanya |

Batas yang perlu diakui di pelajaran:

- Hadiah ke celengan kosong hampir seluruhnya menjadi milik share virtual, dan tidak bisa ditarik siapa pun. Terukur: hadiah 10 lalu Ani menyetor 10, nilai Ani 9,995 HYPE dari isi 20.
- Pembulatan membuat nilai turun paling banyak beberapa wei. Setelah hadiah, `saldoDari` menampilkan 14.999999999999999999, bukan 15.
- Kode ini bahan belajar dan belum diaudit. Jangan dipakai untuk uang sungguhan.

## Lab

Aturan untuk ketiganya:

- Lab 1 dan 2 berdiri sendiri. Lab 3 memuat jawaban `_update` dari lab 2, jadi tulis "selesaikan lab 2 dulu".
- Pesan gagal berbentuk "seharusnya X, ternyata Y" dan menyebut pelakunya.
- Pengguna adalah kontrak `Dompet` di `tes.sol` yang bisa memanggil apa pun, jadi `vm.prank` tidak dibutuhkan.
- Tes lab 2 dan 3 dibagi menjadi dua kontrak turunan `Dasar`. Tanpa itu, kontrak tesnya melewati 24.576 byte dan peringatan compiler muncul di panel pelajar.
- Folder draf juga berisi `benar-*.sol`: jawaban benar yang bentuknya berbeda. Semuanya lulus. Dipakai untuk memastikan tes tidak terlalu ketat.

### Lab 1: `lab/1-koin/`

Token dari nol, tanpa pustaka. Mapping, event, error, dan constructor sudah ada. Nama fungsi mengikuti standar.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Token ERC-20 dari nol. Nama fungsi dan event mengikuti standar, jadi tetap bahasa Inggris.
contract Koin {
    string public constant name = "Koin Belajar";
    string public constant symbol = "KOIN";
    uint8 public constant decimals = 18;

    uint256 public totalSupply;
    mapping(address pemegang => uint256) public balanceOf;
    mapping(address pemilik => mapping(address pemakai => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    error SaldoKurang(uint256 tersedia, uint256 diminta);
    error IzinKurang(uint256 tersedia, uint256 diminta);

    /// Semua koin awal menjadi milik pembuat kontrak.
    constructor(uint256 jumlahAwal) {
        totalSupply = jumlahAwal;
        balanceOf[msg.sender] = jumlahAwal;
        emit Transfer(address(0), msg.sender, jumlahAwal);
    }

    /// Memindahkan koin milik pemanggil.
    function transfer(address to, uint256 value) external returns (bool) {
        // TODO 1: pindahkan koin milik pemanggil lewat _pindah, lalu kembalikan true.
    }

    /// Memberi izin kepada spender untuk memindahkan koin pemanggil, paling banyak value.
    function approve(address spender, uint256 value) external returns (bool) {
        // TODO 2: catat izinnya, terbitkan Approval, lalu kembalikan true.
    }

    /// Memindahkan koin milik from, memakai izin yang ia berikan kepada pemanggil.
    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        // TODO 3: tolak dengan IzinKurang kalau izin untuk pemanggil tidak cukup.
        // Kalau cukup, kurangi izinnya, pindahkan koinnya, lalu kembalikan true.
    }

    function _pindah(address from, address to, uint256 value) internal {
        // TODO 1: tolak dengan SaldoKurang kalau saldo from tidak cukup.
        // Kalau cukup, pindahkan koinnya dan terbitkan Transfer.
    }
}
```

| Fungsi | Perilaku |
|---|---|
| `transfer(to, value)` | Memindahkan koin pemanggil. `SaldoKurang(tersedia, diminta)` kalau tidak cukup. Mengembalikan `true` |
| `approve(spender, value)` | Menimpa izin lama. Tidak memindahkan apa pun. Mengembalikan `true` |
| `transferFrom(from, to, value)` | `IzinKurang(tersedia, diminta)` kalau izin untuk pemanggil tidak cukup. Izin berkurang sebanyak yang dipakai. Mengembalikan `true` |
| `Transfer`, `Approval` | Terbit satu kali per perpindahan dan per `approve` |

Izin tanpa batas boleh berkurang atau tidak. Tes tidak memeriksanya.

Persiapan tes: Ani membuat `Koin(100 ether)`.

| Tes | Memeriksa |
|---|---|
| `testTransferMemindahkanKoin` | 30 dari Ani ke Budi: 70, 30, `totalSupply` tetap 100, hasil `true` |
| `testTransferMelebihiSaldoDitolak` | `SaldoKurang(100, 101)` |
| `testKirimKeDiriSendiri` | Ani mengirim 40 ke dirinya sendiri, saldonya tetap 100 |
| `testApproveMencatatIzin` | Izin 50, saldo Ani tetap 100, lalu diganti 20 |
| `testTransferFromMemakaiIzin` | Citra memindahkan 30 milik Ani ke Budi, sisa izin 20 |
| `testTransferFromMelebihiIzinDitolak` | Tanpa izin `IzinKurang(0, 1)`. Dengan sisa 20, `IzinKurang(20, 21)` |
| `testIzinTidakMenciptakanSaldo` | Izin 500, saldo 100, mengambil 101: `SaldoKurang(100, 101)` |
| `testEvent` | Jumlah event, kedua alamat, dan nilainya |

Kode awal gagal di kedelapan tes. Kebanyakan pesannya "nilai kembalinya seharusnya true", jadi petunjuk pertama mengarahkan ke `return true`.

| File | Kesalahan | Tes yang menangkap |
|---|---|---|
| `salah-izin-tidak-berkurang` | Izin tidak dikurangi, jadi bisa dipakai berulang | `testTransferFromMemakai...`, `testTransferFromMelebihi...` |
| `salah-tanpa-cek-izin` | Siapa pun bisa mengambil koin siapa pun | `testTransferFromMemakai...`, `testTransferFromMelebihi...` |
| `salah-andalkan-panic` | Mengandalkan underflow. Aman, tetapi pemanggil tidak tahu sebabnya | `testTransferFromMelebihi...` |
| `salah-izin-terbalik` | `allowance[msg.sender][from]` | Empat tes |
| `salah-izin-penerima` | `allowance[from][to]`, izin milik penerima, bukan pemanggil | `testTransferFromMemakai...`, `testEvent` |
| `salah-pindah-milik-pemanggil` | `transferFrom` memindahkan koin `msg.sender` | Empat tes |
| `salah-approve-menambah` | `+=` | `testApproveMencatat...` (70, seharusnya 20) |
| `salah-approve-memindahkan` | `approve` ikut memindahkan koin | Tiga tes |
| `salah-saldo-disalin` | Kedua saldo dibaca lebih dulu, lalu ditulis | `testKirimKeDiriSendiri` (140, seharusnya 100) |
| `salah-lupa-return` | `transfer` tanpa `return true` | Tiga tes |
| `salah-event-pemanggil` | `Transfer` berisi `msg.sender`, bukan `from` | `testEvent` |
| `salah-lupa-emit` | `Approval` tidak diterbitkan | `testEvent` |

**Rusak.** Ganti isi `_pindah` dengan kode ini. Tebak apakah ada tes yang gagal, dan yang mana:

```solidity
uint256 saldoPengirim = balanceOf[from];
uint256 saldoPenerima = balanceOf[to];
if (value > saldoPengirim) revert SaldoKurang(saldoPengirim, value);
balanceOf[from] = saldoPengirim - value;
balanceOf[to] = saldoPenerima + value;
emit Transfer(from, to, value);
```

Cek hasil: hanya `testKirimKeDiriSendiri`. Ani mengirim 40 ke dirinya sendiri dan saldonya menjadi 140. Kedua variabel membaca saldo yang sama, dan tulisan kedua menimpa pengurangannya. `totalSupply` tetap 100, jadi koin baru muncul dari udara.

### Lab 2: `lab/2-celengan-token/`

Celengan untuk token ERC-20 apa pun, 1 token menjadi 1 share. `kunci` dan `bukaPada` sudah ada, sama seperti modul 5. Pelajar menulis kepala kontrak, constructor, dan seluruh `_update` sendiri.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20, IERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// Celengan untuk satu jenis token. Penabung memegang share, dan share itu sendiri adalah token.
// TODO 1: jadikan kontrak ini turunan ERC20, lalu isi nama dan simbolnya di constructor.
contract CelenganToken {
    using SafeERC20 for IERC20;

    uint256 public constant KUNCI_MAKS = 365 days;

    IERC20 public immutable aset;
    mapping(address penabung => uint256) public bukaPada;

    event Dikunci(address indexed penabung, uint256 bukaPada);

    error MasihTerkunci(uint256 bukaPada);
    error KunciTerlaluLama(uint256 maksimum, uint256 diminta);

    constructor(IERC20 aset_) {
        aset = aset_;
    }

    /// Menyetor token yang sudah diizinkan lewat approve. 1 token menjadi 1 share.
    function setor(uint256 jumlah) external {
        // TODO 2: ambil token dari pemanggil lewat SafeERC20, lalu cetak share sebanyak itu untuknya.
    }

    /// Menukar share kembali menjadi token.
    function tarik(uint256 jumlah) external {
        // TODO 2: bakar share pemanggil, lalu kirim token sebanyak itu kepadanya lewat SafeERC20.
    }

    /// Mengunci share pemanggil selama `lama` detik dari sekarang. Bisa diperpanjang, tidak bisa dipersingkat.
    function kunci(uint256 lama) external {
        if (lama > KUNCI_MAKS) revert KunciTerlaluLama(KUNCI_MAKS, lama);
        uint256 waktuBuka = block.timestamp + lama;
        if (waktuBuka < bukaPada[msg.sender]) revert MasihTerkunci(bukaPada[msg.sender]);
        bukaPada[msg.sender] = waktuBuka;
        emit Dikunci(msg.sender, waktuBuka);
    }

    // TODO 3: tulis ulang _update supaya share milik orang yang terkunci tidak bisa keluar.
    // Kalau belum waktunya, tolak dengan MasihTerkunci. Kalau sudah, jalankan _update milik ERC20.
}
```

| Bagian | Perilaku |
|---|---|
| Kontrak | Turunan `ERC20`. Nama dan simbolnya bebas |
| `setor(jumlah)` | Mengambil token yang sudah diizinkan, lalu mencetak share. Bekerja untuk token yang tidak menjawab, dan menolak token yang menjawab `false` |
| `tarik(jumlah)` | Membakar share, lalu mengirim token. Share kurang ditolak oleh `ERC20` |
| Kunci | Share milik orang yang terkunci tidak bisa keluar lewat jalan mana pun: `MasihTerkunci(bukaPada)`. Menyetor dan menerima tetap boleh. Terbuka tepat pada detik `bukaPada` |

Persiapan tes: Ani dan Budi masing-masing 10 token, dengan izin 10 untuk celengan.

| Tes | Memeriksa |
|---|---|
| `testSetorMencetakShare` | Token berpindah, share Ani 5, share Budi 7, jumlah 12 |
| `testSetorTanpaIzinDitolak` | Citra punya token tetapi belum `approve` |
| `testTarikMengembalikanToken` | Share dibakar, token kembali, kelebihan ditolak |
| `testShareBisaPindahLaluDitarik` | Budi menarik share pemberian Ani |
| `testTokenTanpaNilaiKembali` | Token gaya USDT bisa disetor dan ditarik |
| `testTokenYangMenjawabFalse` | Setoran ditolak |
| `testKunciMenahanSemuaJalanKeluar` | `tarik`, `transfer`, dan `transferFrom` oleh Citra. Budi tidak terpengaruh |
| `testKunciTidakMenahanYangMasuk` | Ani yang terkunci tetap bisa menyetor dan menerima share |
| `testTerbukaTepatPadaWaktunya` | Satu detik sebelumnya ditolak, tepat waktunya berhasil |

Kode awal gagal di kesepuluh tes.

| File | Kesalahan | Tes yang menangkap |
|---|---|---|
| `salah-kunci-hanya-di-tarik` | Kunci dilewati dengan memindahkan share ke Budi. Paling penting di lab ini | `testKunciMenahan...` |
| `salah-kunci-di-tarik-dan-transfer` | `transferFrom` masih terbuka | `testKunciMenahan...` |
| `salah-kunci-pemanggil` | `bukaPada[msg.sender]`. Citra yang memakai izin Ani lolos | `testKunciMenahan...`, `testKunciTidakMenahan...` |
| `salah-kunci-penerima` | `bukaPada[to]` | Tiga tes |
| `salah-kunci-dua-arah` | `from` dan `to` sama-sama diperiksa, setoran ikut tertahan | `testKunciTidakMenahan...` |
| `salah-lupa-super` | `_update` hanya memeriksa. Share tidak pernah tercatat, tanpa error | Lima tes |
| `salah-batas-waktu` | `<=` | `testTerbukaTepat...` |
| `salah-hasil-diabaikan` | `aset.transferFrom(...)` tanpa memeriksa. Compiler tidak memberi peringatan | `testTokenTanpa...`, `testTokenYang...` |
| `salah-periksa-bool` | `require(aset.transferFrom(...))`. Token tanpa jawaban ditolak | `testTokenTanpa...` |
| `salah-ambil-dengan-transfer` | `aset.safeTransfer(address(this), ...)`. Celengan mengirim ke dirinya sendiri, bukan mengambil dari pemanggil | Delapan tes |
| `salah-cetak-tanpa-ambil` | Share dicetak tanpa mengambil token | Sembilan tes |
| `salah-lupa-bakar` | Token dikirim, share tetap | Empat tes |

**Rusak.** Dua percobaan terpisah, tebak dulu:

1. Hapus `_update`. Taruh pemeriksaan kunci di awal `tarik`, dan timpa `transfer` dengan pemeriksaan yang sama:

   ```solidity
   function transfer(address to, uint256 value) public override returns (bool) {
       if (block.timestamp < bukaPada[msg.sender]) revert MasihTerkunci(bukaPada[msg.sender]);
       return super.transfer(to, value);
   }
   ```

2. Kembalikan `_update`, lalu hapus baris `super._update(from, to, value);`.

Cek hasil:

1. Satu tes gagal, `testKunciMenahanSemuaJalanKeluar`: Citra memakai izin dari Ani dan memindahkan share yang terkunci lewat `transferFrom`.
2. Kode tetap di-compile, dan `setor` berhasil. Token Ani masuk, share-nya 0. Lima tes gagal. Tandanya hanya peringatan compiler: `to` dan `value` tidak terpakai, dan fungsinya bisa dijadikan `view`.

### Lab 3: `lab/3-hypejar-share/`

`HypeJar` v3. Warisan, constructor, `kunci`, `_update`, `saldoDari`, dan `beriHadiah` sudah ada. Bagian yang dikosongkan:

```solidity
    receive() external payable {
        // TODO 2: HYPE dari kontrak WHYPE cukup diterima. HYPE dari siapa pun selain itu adalah setoran.
    }

    /// Menarik sejumlah HYPE dengan membakar share secukupnya.
    function tarik(uint256 jumlah) external {
        // TODO 2: bakar share pemanggil lewat withdraw, dengan kontrak ini sebagai penerima WHYPE-nya.
        // Buka bungkusnya, lalu kirim HYPE ke pemanggil. Tolak dengan KirimGagal kalau pengirimannya gagal.
    }

    // TODO 3: tulis ulang maxRedeem. Selama terkunci, jawabannya 0.

    function _setor() internal {
        // TODO 1: hitung share untuk msg.value dengan previewDeposit. Kalau hasilnya 0, tolak dengan JumlahNol.
        // Bungkus HYPE-nya menjadi WHYPE, cetak share untuk pemanggil, lalu terbitkan Deposit.
        // Urutannya penting: kapan harga share harus dihitung?
    }

    // TODO 4: tulis ulang _decimalsOffset supaya penyetor pertama tidak bisa merugikan penyetor berikutnya.
```

| Bagian | Perilaku |
|---|---|
| `setor()` dan HYPE langsung | Share sesuai harga sebelum setoran masuk. `JumlahNol()` kalau hasilnya 0 share. `Deposit(sender, owner, assets, shares)` terbit satu kali |
| `tarik(jumlah)` | `jumlah` dalam HYPE, bukan share. HYPE tiba di pemanggil, tidak ada HYPE tertinggal di `HypeJar` |
| `maxRedeem`, `maxWithdraw` | 0 saat terkunci. Selain itu seluruh milik penabung |
| Penyetor pertama | Budi menyetor 1 wei, 10 WHYPE dikirim langsung, lalu Ani menyetor 10. Nilai Ani paling sedikit 9,99 HYPE |

Tes membandingkan nilai dengan toleransi 0,000001 HYPE, dan tidak memeriksa jumlah share mentah. Offset 3 atau lebih sama-sama lulus.

| Tes | Memeriksa |
|---|---|
| `testSetorMencetakShare` | Ani 5, Budi 7, nilai masing-masing benar |
| `testSetorNolDitolak` | `JumlahNol()` |
| `testSetorSesudahHargaNaik` | Isi bertambah 5: nilai Ani 10. Budi menyetor 10 dan mendapat nilai 10 |
| `testEventDeposit` | Satu event, alamat, aset, dan share |
| `testKirimLangsungAdalahSetoran` | 4 HYPE tanpa memanggil fungsi |
| `testTarikMengirimHype` | Harga dua kali lipat, Ani menarik 4 dari 10: sisa 6, Budi tetap 14, 7 ditolak |
| `testCatatanSudahBenarSaatHypeTiba` | Di dalam `receive()` milik Ani, nilainya sudah 3 |
| `testPenerimaTanpaReceive` | Citra mendapat `KirimGagal`, lalu berhasil lewat `withdraw` standar |
| `testBatasTarikJujurSaatTerkunci` | `maxRedeem` dan `maxWithdraw` 0, lalu kembali penuh tepat waktu |
| `testKunciMenahanSemuaJalanKeluar` | `tarik`, `withdraw`, `redeem`, `transfer`. Error apa pun diterima |
| `testPenyetorPertamaTidakMerugikanBerikutnya` | Nilai Ani paling sedikit 9,99 |

Kode awal gagal di kedua belas tes.

| File | Kesalahan | Tes yang menangkap |
|---|---|---|
| `salah-hitung-sesudah-bungkus` | `previewDeposit` dipanggil setelah `WHYPE.deposit`. Paling penting di lab ini | Tujuh tes (2,4987, seharusnya 5) |
| `salah-satu-banding-satu` | Mencetak share sebanyak `msg.value` | `testSetorSesudah...` (13,3333, seharusnya 10) |
| `salah-receive-selalu-setor` | HYPE dari WHYPE dianggap setoran, dan gas 2.300 habis | Empat tes |
| `salah-receive-kosong` | HYPE langsung masuk tanpa pemilik | `testKirimLangsung...` |
| `salah-receive-hanya-whype` | HYPE langsung ditolak | `testKirimLangsung...` |
| `salah-tanpa-buka-bungkus` | Pemanggil menerima WHYPE, bukan HYPE | Tiga tes |
| `salah-bakar-share-sejumlah-hype` | `_burn(msg.sender, jumlah)`. Aset dan share tertukar | `testTarikMengirim...`, `testCatatan...` |
| `salah-pemilik-tertukar` | `withdraw(jumlah, msg.sender, address(this))` | Empat tes |
| `salah-kirim-sebelum-bakar` | HYPE dikirim sebelum share dibakar, dan jumlah share dihitung dari isi yang sudah berkurang | Tiga tes |
| `salah-lupa-cek-hasil` | Hasil `call` diabaikan | `testPenerima...` |
| `salah-tanpa-maxredeem` | Batas tetap menyebut penuh saat terkunci | `testBatas...` |
| `salah-hanya-maxwithdraw` | `maxRedeem` masih penuh | `testBatas...` |
| `salah-tanpa-offset` | Offset bawaan 0 | `testPenyetorPertama...` (6,6666, seharusnya paling sedikit 9,99) |
| `salah-lupa-emit` | `Deposit` tidak diterbitkan | `testEventDeposit` |

**Rusak.** Dua percobaan terpisah:

1. Di `_setor`, pindahkan `WHYPE.deposit{value: msg.value}();` ke baris pertama. Ani menyetor 5 ke celengan kosong. Tebak nilai miliknya.
2. Kembalikan, lalu hapus `_decimalsOffset`. Tebak tes mana yang gagal.

Cek hasil:

1. Sekitar 2,5 HYPE. Isi vault sudah 5 saat harga dihitung, jadi Ani hanya mendapat 999 share. Separuh isinya menjadi milik 1.000 share virtual. Tujuh tes gagal.
2. Hanya `testPenyetorPertamaTidakMerugikanBerikutnya`. Nilai Ani 6,6666 dari 10 HYPE. Semua tes lain lulus, jadi kesalahan ini tidak terlihat dalam pemakaian biasa.

## Visual

### Kontrak contoh untuk Penjelajah

Semua langkah dan hasil berasal dari simulator.

#### Kontrak A: `KoinContoh`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// Token lengkap dalam tiga baris, karena isinya dipinjam dari OpenZeppelin.
contract KoinContoh is ERC20 {
    constructor() ERC20("Koin Contoh", "CTH") {
        _mint(msg.sender, 100 ether);
    }
}
```

Tulis di dekatnya: kodenya dipinjam, pelajar akan menulis intinya sendiri di lab 1 dan membongkar pinjaman ini di bagian 2. Dengan cara ini jawaban lab 1 tidak terlihat di Penjelajah. Ani yang men-deploy, jadi ia memegang 100 koin.

| # | Akun | Panggilan | Hasil | Sesudahnya | Pelajaran |
|---|---|---|---|---|---|
| 1 | Ani | `transfer(Budi, 10 ether)` | `true`, event `Transfer` | Ani 90, Budi 10 | Sama seperti WHYPE |
| 2 | Ani | `approve(Citra, 50 ether)` | `true`, event `Approval` | Saldo tidak berubah, `_allowances[Ani][Citra]` 50 | Izin bukan perpindahan |
| 3 | Citra | `transferFrom(Ani, Citra, 30 ether)` | `true`, event `Transfer(Ani, Citra)` | Ani 60, Citra 30, izin 20 | Ani tidak menandatangani apa pun di langkah ini |
| 4 | Citra | `transferFrom(Ani, Citra, 30 ether)` | `ERC20InsufficientAllowance(Citra, 20 ether, 30 ether)` | Tidak berubah | Izin adalah batas |
| 5 | Ani | `transfer(Budi, 60 ether)` | `true` | Ani 0, Budi 70, izin tetap 20 | Izin tidak ikut hilang saat saldo habis |
| 6 | Citra | `transferFrom(Ani, Citra, 20 ether)` | `ERC20InsufficientBalance(Ani, 0, 20 ether)` | Tidak berubah | Izin bukan jaminan ada isinya |
| 7 | Budi | `transfer(Ani, 40 ether)` | `true` | Ani 40, Budi 30 | |
| 8 | Citra | `transferFrom(Ani, Citra, 20 ether)` | `true` | Ani 20, Citra 50, izin 0 | Izin lama berlaku untuk koin yang baru datang |

Tebakan untuk langkah 8 ditulis di daftar langkah, di atas komponennya. Kuis 2 memakai kasus baru, sesudah "Cek hasil". Setelah itu, jelaskan izin tanpa batas: banyak aplikasi meminta `type(uint256).max` supaya pengguna cukup menyetujui sekali. Kalau kontrak yang diberi izin punya celah, seluruh saldo sekarang dan nanti bisa diambil. Mitigasinya: izin secukupnya, dan cabut dengan `approve(spender, 0)`.

#### Kontrak B: `KoinBerbatas`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// Setiap orang boleh mengambil koin, tetapi tidak boleh memegang lebih dari 100.
contract KoinBerbatas is ERC20 {
    uint256 public constant BATAS = 100 ether;

    error MelebihiBatas(address penerima, uint256 saldo);

    constructor() ERC20("Koin Berbatas", "KBTS") {}

    function ambil(uint256 jumlah) external {
        _mint(msg.sender, jumlah);
    }

    function buang(uint256 jumlah) external {
        _burn(msg.sender, jumlah);
    }

    function _update(address from, address to, uint256 value) internal override {
        // Diperiksa sesudahnya. Memeriksa lebih dulu akan menolak kirim ke diri sendiri.
        super._update(from, to, value);
        if (to != address(0) && balanceOf(to) > BATAS) revert MelebihiBatas(to, balanceOf(to));
    }
}
```

| # | Akun | Panggilan | Hasil | Sesudahnya | Pelajaran |
|---|---|---|---|---|---|
| 1 | Ani | `ambil(60 ether)` | event `Transfer(alamat nol, Ani)` | Ani 60 | Mencetak adalah perpindahan dari alamat nol |
| 2 | Ani | `ambil(60 ether)` | `MelebihiBatas(Ani, 120 ether)` | Tidak berubah | Cetak lewat `_update` |
| 3 | Budi | `ambil(80 ether)` | berhasil | Budi 80 | |
| 4 | Ani | `transfer(Budi, 30 ether)` | `MelebihiBatas(Budi, 110 ether)` | Tidak berubah | `transfer` tidak pernah disentuh di kode ini |
| 5 | Budi | `buang(50 ether)` | event `Transfer(Budi, alamat nol)` | Budi 30, `_totalSupply` 90 | Membakar juga lewat `_update` |
| 6 | Ani | `transfer(Budi, 30 ether)` | `true` | Ani 30, Budi 60 | |

Ajakan sebelum langkah 2 dan 4 hanya bertanya "diterima atau ditolak?".

#### Kontrak C: `HypeJar` v3

Solusi lab 3, tanpa argumen. Dipakai di bagian 5.

| # | Akun | Panggilan | Hasil | Sesudahnya |
|---|---|---|---|---|
| 1 | Ani | `setor()` + 10 HYPE | event `Transfer` dan `Deposit` | `_balances[Ani]` 10000 × 10^18, WHYPE di `HypeJar` 10 |
| 2 | Citra | `beriHadiah()` + 5 HYPE | berhasil, tanpa event yang dikenal | `_balances` tidak berubah, WHYPE di `HypeJar` 15 |
| 3 | Ani | `saldoDari(Ani)` | 14999999999999999999 | |
| 4 | Budi | Kirim 15 HYPE langsung | event `Deposit` | `_balances[Budi]` 10000000000000000000333 |
| 5 | Budi | `saldoDari(Budi)` | 14999999999999999999 | |
| 6 | Ani | `kunci(7 days)` | event `Dikunci(Ani, 1798761600)` | |
| 7 | Ani | `maxWithdraw(Ani)` | 0 | |
| 8 | Ani | `tarik(12 ether)` | `ERC4626ExceededMaxWithdraw(Ani, 12 ether, 0)` | Tidak berubah |
| 9 | Ani | `transfer(Budi, 1000 ether)` | `MasihTerkunci(1798761600)` | Tidak berubah |
| 10 | - | Majukan waktu `7 days` | Waktu 1798761600 | |
| 11 | Ani | `maxWithdraw(Ani)` | 14999999999999999999 | |
| 12 | Ani | `tarik(12 ether)` | event `Withdraw` | HYPE Ani 10.002, WHYPE di `HypeJar` 18 |
| 13 | Ani | `saldoDari(Ani)` | 2999999999999999999 | `saldoDari(Budi)` 15 ether |

Dua hal yang wajib dijelaskan di dekatnya:

- Penjelajah menulis keterangan "10000 ether" di samping share Ani. Itu dihitung dengan 18 desimal, sedangkan share punya 21. Artinya bukan 10.000 HYPE. Pakai `saldoDari` untuk melihat nilainya.
- Menyetor lewat `deposit(assets, receiver)` butuh `approve` di kontrak WHYPE, dan Penjelajah hanya memanggil satu kontrak. Sudah diuji lewat tes: tanpa `approve` ditolak, dengan `approve` berhasil dan nilainya 5.

### Visual: share dan aset

Diusulkan karena Penjelajah hanya menjalankan satu kontrak dengan satu rumus. Visual ini membandingkan tiga rumus untuk kejadian yang sama, dan menunjukkan siapa yang menanggung selisihnya.

Letak: bagian 4. Folder `visual/`. Tidak butuh perubahan mesin.

| Label di layar | Share untuk setoran `a` | Aset untuk `s` share |
|---|---|---|
| Rumus A | `a × S / T`, atau `a` kalau `S` = 0 | `s × T / S` |
| Rumus B | `a × (S + 1) / (T + 1)` | `s × (T + 1) / (S + 1)` |
| Rumus C | `a × (S + 1000) / (T + 1)` | `s × (T + 1) / (S + 1000)` |

`T` adalah isi vault dalam wei, `S` jumlah semua share. Semua pembagian dibulatkan ke bawah. Hitung dengan `bigint`, jangan `number`.

**State**

| Nama | Isi |
|---|---|
| `rumus` | `A`, `B`, atau `C`. Mengganti rumus mempertahankan langkah, supaya perbedaannya langsung terlihat |
| `skenario` | 1 atau 2. Mengganti skenario kembali ke langkah 0 |
| `kiriman` | 0, 5, 10, atau 20 WHYPE. Hanya untuk skenario 2, bawaannya 10 |
| `langkah` | 0 sampai 5 |

Tampilan: satu batang untuk isi vault, dibagi menurut pemilik share: Ani, Budi, dan "tidak dimiliki siapa pun" untuk share virtual. Di bawahnya tabel share dan nilai tiap orang. Setiap langkah setoran menampilkan pembagiannya dengan angka, termasuk sisa yang dibuang. Setelah langkah 5, tampilkan perubahan milik Ani dan Budi dibanding awal.

Kontrol: Mundur, Maju, Ulang, pilihan rumus, skenario, dan kiriman. Semua bisa dipakai dengan keyboard. Perubahan diumumkan lewat `aria-live`. Warna selalu ditemani teks. Lebar batang tidak dianimasikan kalau reduced motion aktif.

Label memakai "Rumus A/B/C" dan "Skenario 1/2". Jangan menulis "serangan", "aman", atau "OpenZeppelin" sebelum langkah terakhir. Penjelasan bahwa B adalah bawaan OpenZeppelin dan C milik `HypeJar` v3 ditulis di pelajaran, sesudah kuis 6.

**Contoh hitungan**

Angka dibulatkan ke 4 desimal terdekat. Share ditulis apa adanya.

Skenario 1. Ani menyetor 10, Citra memberi 5, Budi menyetor 15, lalu Ani dan Budi menebus semuanya.

Rumus A:

| Langkah | Isi vault | Semua share | Share Ani | Share Budi | Nilai Ani | Nilai Budi |
|---|---|---|---|---|---|---|
| 1. Ani menyetor 10 | 10 | 10 × 10^18 | 10 × 10^18 | 0 | 10 | 0 |
| 2. Citra memberi 5 | 15 | 10 × 10^18 | 10 × 10^18 | 0 | 15 | 0 |
| 3. Budi menyetor 15 | 30 | 20 × 10^18 | 10 × 10^18 | 10 × 10^18 | 15 | 15 |
| 4. Ani menebus | 15 | 10 × 10^18 | 0 | 10 × 10^18 | 0 | 15 |
| 5. Budi menebus | 0 | 0 | 0 | 0 | 0 | 0 |

Rumus B dan C memberi angka yang sama setelah dibulatkan, dengan dua perbedaan. Nilai Ani dan Budi kurang 1 wei di langkah 2 dan 3, dan 1 wei tertinggal di akhir. Share di rumus C 1.000 kali lebih banyak, dan share Budi di langkah 3 adalah 10000000000000000000333.

Skenario 2 dengan kiriman 10. Budi menyetor 1 wei, Budi mengirim 10 WHYPE langsung ke vault, Ani menyetor 10, lalu Budi dan Ani menebus semuanya.

Rumus A:

| Langkah | Isi vault | Semua share | Share Ani | Share Budi | Nilai Ani | Nilai Budi |
|---|---|---|---|---|---|---|
| 1. Budi menyetor 1 wei | 1 wei | 1 | 0 | 1 | 0 | 1 wei |
| 2. Budi mengirim 10 | 10 | 1 | 0 | 1 | 0 | 10 |
| 3. Ani menyetor 10 | 20 | 1 | 0 | 1 | 0 | 20 |
| 4. Budi menebus | 0 | 0 | 0 | 0 | 0 | 0 |
| 5. Ani menebus | 0 | 0 | 0 | 0 | 0 | 0 |

Rumus B:

| Langkah | Isi vault | Semua share | Share Ani | Share Budi | Nilai Ani | Nilai Budi |
|---|---|---|---|---|---|---|
| 1. Budi menyetor 1 wei | 1 wei | 1 | 0 | 1 | 0 | 1 wei |
| 2. Budi mengirim 10 | 10 | 1 | 0 | 1 | 0 | 5 |
| 3. Ani menyetor 10 | 20 | 2 | 1 | 1 | 6,6667 | 6,6667 |
| 4. Budi menebus | 13,3333 | 1 | 1 | 0 | 6,6667 | 0 |
| 5. Ani menebus | 6,6667 | 0 | 0 | 0 | 0 | 0 |

Rumus C:

| Langkah | Isi vault | Semua share | Share Ani | Share Budi | Nilai Ani | Nilai Budi |
|---|---|---|---|---|---|---|
| 1. Budi menyetor 1 wei | 1 wei | 1.000 | 0 | 1.000 | 0 | 1 wei |
| 2. Budi mengirim 10 | 10 | 1.000 | 0 | 1.000 | 0 | 5 |
| 3. Ani menyetor 10 | 20 | 2.999 | 1.999 | 1.000 | 9,9975 | 5,0013 |
| 4. Budi menebus | 14,9987 | 1.999 | 1.999 | 0 | 9,9975 | 0 |
| 5. Ani menebus | 5,0013 | 0 | 0 | 0 | 0 | 0 |

Hasil akhir skenario 2 dalam wei, untuk semua kiriman. Perubahan dihitung terhadap uang di tangan sebelum langkah 1.

| Rumus | Kiriman | Perubahan Ani | Perubahan Budi | Tertinggal di vault |
|---|---|---|---|---|
| A | 0 | 0 | 0 | 0 |
| A | 5 | -2499999999999999999 | 2499999999999999999 | 0 |
| A | 10 | -10000000000000000000 | 10000000000000000000 | 0 |
| A | 20 | -10000000000000000000 | 10000000000000000000 | 0 |
| B | 0 | 0 | 0 | 0 |
| B | 5 | -999999999999999999 | -2000000000000000001 | 3000000000000000000 |
| B | 10 | -3333333333333333333 | -3333333333333333334 | 6666666666666666667 |
| B | 20 | -10000000000000000000 | -5000000000000000000 | 15000000000000000000 |
| C | 0 | 0 | 0 | 0 |
| C | 5 | -833472245374228 | -2499583263877312887 | 2500416736122687115 |
| C | 10 | -2500625156289071 | -4998749687421855465 | 5001250312578144536 |
| C | 20 | -6668889629876625 | -9996665555185061688 | 10003334444814938313 |

Yang harus terbaca dari visual:

- Rumus A, kiriman 10: Ani mendapat 0 share, dan Budi membawa pulang uangnya. Kiriman yang lebih besar tidak menambah hasil Budi.
- Rumus B: Budi tidak pernah untung, tetapi Ani bisa kehilangan segalanya (kiriman 20). "Tidak menguntungkan penyerang" tidak sama dengan "korban aman".
- Rumus C: kerugian Ani di bawah 0,1 persen, sedangkan Budi kehilangan sekitar separuh kirimannya. Supaya Ani mendapat 0 share, Budi harus mengirim sekitar 20.000 WHYPE, dan separuhnya hilang.

**Tes logika yang diminta**

- Setiap langkah di empat tabel di atas dan seluruh tabel akhir, dalam wei.
- Di setiap langkah, isi vault ditambah uang di tangan ketiga orang tidak berubah.
- Nilai Ani ditambah nilai Budi tidak pernah melebihi isi vault.
- Model dibandingkan dengan `contoh/HitungShare.sol` (`VaultA`, `VaultB`, `VaultC`) di `Simulator`. Pembandingnya sudah ada dan lulus untuk 15 kombinasi: `kerja/tes/contoh.test.ts` di folder draf.

### Penyederhanaan yang ditulis di dekat komponen

- Gas tidak dihitung.
- Di visual, Budi selalu menyetor sebelum Ani. Di jaringan sungguhan, penyerang harus mendahului transaksi korban.
- Harga share di visual hanya naik karena kiriman. Vault sungguhan juga bisa rugi, dan harga share-nya turun.
- Visual membolehkan setoran yang menghasilkan 0 share, sama seperti `deposit` bawaan OpenZeppelin. `setor` di `HypeJar` v3 menolaknya.

## Kuis

**1. Sebuah kontrak toko menjual barang seharga 10 koin. Ani memanggil `koin.transfer(toko, 10)`. Apa yang diketahui kontrak toko pada saat itu?** (pembuka bagian 1)

- A. Pengirim dan jumlahnya, karena `receive()` toko dijalankan. *Salah: `receive()` berjalan untuk HYPE. Di sini yang berubah hanya angka di kontrak koin.*
- B. Pengirim dan jumlahnya, dari event `Transfer`. *Salah: event hanya bisa dibaca dari luar chain.*
- C. Hanya jumlahnya, lewat `msg.value`. *Salah: `msg.value` berisi HYPE, bukan token.*
- D. Tidak ada. **Benar: kode toko tidak dijalankan. Karena itu toko harus mengambil sendiri koinnya, dan untuk itu ia butuh izin.**

**2. Ani memberi Citra izin 50, dan Citra sudah memakai 30. Lalu Ani memanggil `approve` untuk Citra dengan jumlah 10. Berapa izin Citra sekarang?** (setelah Penjelajah `KoinContoh`)

- A. 30, karena sisa 20 ditambah 10. *Salah: `approve` menulis angka baru, tidak menjumlahkan.*
- B. 10. **Benar: `approve` menimpa izin lama.**
- C. 60, karena 50 ditambah 10. *Salah: yang 30 sudah dipakai, dan `approve` tidak menjumlahkan.*
- D. 20, karena izin lama belum habis. *Salah: izin lama tidak perlu habis dulu untuk diganti.*

**3. `KoinBerbatas` hanya menimpa `_update`. Panggilan mana yang ikut terkena batas 100 koin?** (sebelum Penjelajah `KoinBerbatas`)

- A. Hanya `ambil`, karena fungsi itu ada di kontrak yang sama. *Salah: `ambil` memanggil `_mint`, dan `_mint` memanggil `_update`. Fungsi lain juga begitu.*
- B. Hanya `transfer`, karena `_update` mengurus perpindahan. *Salah: mencetak juga dianggap perpindahan, dari alamat nol.*
- C. `ambil`, `transfer`, dan `transferFrom`. **Benar: ketiganya berakhir di `_update`, dan versi milik turunan yang dijalankan.**
- D. Tidak ada, karena `transfer` milik induk memanggil `_update` milik induk. *Salah: panggilan ke fungsi `virtual` selalu memakai versi turunan paling akhir, sama seperti method di Python.*

**4. Sebuah token menjawab `false` saat gagal, tanpa revert. Kontrakmu menjalankan `token.transferFrom(msg.sender, address(this), 5);` lalu mencetak 5 share. Apa yang terjadi kalau pemanggil tidak punya token?**

- A. Pemanggil mendapat 5 share tanpa membayar. **Benar: jawabannya diabaikan. `SafeERC20` mengubah `false` menjadi revert.**
- B. Compiler menolak, karena hasilnya tidak ditampung. *Salah: compiler bahkan tidak memberi peringatan.*
- C. Transaksi revert, karena interface meneruskan kegagalan. *Salah: yang diteruskan hanya revert. `false` adalah jawaban yang sah.*
- D. Share tercetak, lalu dibatalkan di akhir blok. *Salah: tidak ada pemeriksaan otomatis setelah transaksi selesai.*

**5. Isi vault 10 WHYPE, semua share 3 (hitungan tanpa share virtual). Budi menyetor 5 WHYPE, dan hasil baginya 1,5 share. Berapa yang ia dapat?** (sebelum materi pembulatan)

- A. 1 share. **Benar: dibulatkan ke bawah. Sisanya menjadi milik semua pemegang share, bukan milik Budi.**
- B. 1,5 share. *Salah: EVM hanya mengenal bilangan bulat. Desimal token hanya cara menampilkan.*
- C. 2 share. *Salah: Budi akan membayar 5 untuk 2 dari 5 share, yang bernilai 6. Selisihnya diambil dari penabung lama.*
- D. Ditolak, karena tidak habis dibagi. *Salah: hampir tidak ada setoran yang habis dibagi. Standar mengatur arah pembulatannya.*

**6. Rumus A. Vault kosong. Budi menyetor 1 wei dan mendapat 1 share, lalu mengirim 10 WHYPE langsung ke vault. Ani menyetor 10 WHYPE. Berapa share Ani?** (di atas visual, sebelum skenario 2 dijalankan)

- A. 10 × 10^18, karena 1 wei selalu 1 share. *Salah: itu harga sebelum kiriman Budi.*
- B. 1 share. *Salah: hampir. Hitung 10 WHYPE dikali 1, dibagi isi vault. Isinya 10 WHYPE lebih 1 wei.*
- C. 0 share. **Benar: hasil baginya sedikit di bawah 1, lalu dibulatkan ke bawah.**
- D. Setorannya ditolak. *Salah: rumusnya sah, dan tidak ada yang memeriksa hasil 0.*

**7. Seorang temanmu membuat vault dengan kunci waktu. Ia hanya menimpa `maxWithdraw` supaya menjawab 0 saat terkunci. Penarikan memang ditolak di `_update`. Apa yang masih salah?** (sebelum lab 3)

- A. Tidak ada, karena dananya tidak bisa keluar. *Salah: dananya aman, tetapi vault memberi jawaban yang salah kepada kontrak lain.*
- B. `maxRedeem` masih menjawab penuh. **Benar: di OpenZeppelin, `maxWithdraw` dihitung dari `maxRedeem`, bukan sebaliknya. Kontrak yang mengandalkan `maxRedeem` akan mencoba dan gagal.**
- C. `maxWithdraw` seharusnya revert, bukan menjawab 0. *Salah: standar melarang fungsi ini revert.*
- D. `previewRedeem` seharusnya juga 0. *Salah: standar meminta `preview` mengabaikan batas seperti kunci.*

## Pertanyaan wawancara

**1. Kenapa ERC-20 butuh `approve` dan `transferFrom`, dan apa risiko izin tanpa batas?**

Jawaban kuat menyebut: `transfer` tidak menjalankan kode penerima, jadi kontrak tidak tahu siapa yang membayar. Dengan izin, kontrak menarik token dan mencatatnya dalam satu transaksi. Izin tanpa batas menghemat satu transaksi per pemakaian, tetapi berlaku untuk saldo sekarang dan nanti, tanpa masa berlaku. Kalau kontrak yang diberi izin punya celah, seluruh saldo bisa diambil. Mitigasi: izin secukupnya dan mencabut izin lama. Nilai tambah: menyebut `permit` sebagai izin lewat tanda tangan.

**2. Jelaskan serangan inflasi pada vault ERC-4626, dan bagaimana kamu mencegahnya.**

Jawaban kuat menyebut: penyerang menjadi penyetor pertama dengan jumlah sangat kecil, lalu mengirim aset langsung ke vault sehingga harga satu share melonjak. Setoran korban dibulatkan ke bawah menjadi sedikit atau 0 share. Penyebabnya gabungan pembulatan dan isi vault yang bisa ditambah tanpa mencetak share. Pencegahan: share virtual dengan offset, setoran awal oleh pembuat vault, atau menolak hasil di bawah jumlah minimum yang diminta penyetor. Nilai tambah: dengan offset 0, penyerang tidak untung, tetapi korban tetap bisa rugi.

**3. Kamu harus menambah aturan "share tidak bisa keluar selama terkunci" di atas OpenZeppelin. Di mana kamu menaruhnya, dan apa lagi yang harus berubah?**

Jawaban kuat menyebut: di `_update`, karena `transfer`, `transferFrom`, dan pembakaran melewatinya. Yang diperiksa adalah pemilik (`from`), bukan pemanggil, dan `super._update` wajib dipanggil. `maxRedeem` harus menjawab 0 supaya kontrak lain tidak salah hitung, dan `maxWithdraw` ikut lewat perhitungan bawaan. Nilai tambah: memeriksa versi pustaka lebih dulu, karena cara v4 (`_beforeTokenTransfer`) sudah dihapus di v5.

## Permintaan ke lead

Tidak ada permintaan yang menghalangi. Mesin sekarang sudah cukup untuk ketiga lab, dan `vm.prank` tidak dibutuhkan.

| # | Usulan, tidak wajib | Alasan |
|---|---|---|
| 1 | `tes/lab.test.ts` juga menjalankan file `benar-*.sol` dan memastikan semuanya lulus | Penguji modul lain menemukan tes yang menolak jawaban benar berbentuk lain. File-nya sudah ada di draf, satu atau dua per lab |

Keputusan yang diminta:

1. **Fitur v2 yang dilepas** di v3: `dijeda`, `pemilik`, `daftarPenabung`, `target`, dan `progresBps`. Alasannya ada di tabel "Yang berubah dari v2". Brief modul 5 menulis `target` tetap ada. Mengembalikannya butuh sekitar delapan baris di kode awal, tanpa TODO baru.
2. **Kunci waktu dipertahankan.** Setelah dicoba, biayanya kecil: satu baris di `_update` (lab 2) dan satu fungsi `maxRedeem` (lab 3).
