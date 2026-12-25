# Brief: HYPE masuk dan keluar

Semua kode Solidity di bawah sudah di-compile dengan solc 0.8.39 (target Cancun) dan dijalankan di simulator. Lab 3, tes event, dan semua langkah yang memajukan waktu memakai salinan `src/mesin/` dengan tambahan yang diminta di bagian [Permintaan ke lead](#permintaan-ke-lead). `src/mesin/` sendiri tidak diubah.

Draf lengkap (kode awal, solusi, tes, jawaban salah, kontrak contoh, patch mesin, dan laporan hasil):
`C:\Users\asus\AppData\Local\Temp\claude\s\539168599859\scratchpad\penulis-05-k7q2\`

## Tujuan

Setelah modul ini, pelajar bisa:

1. Membuat fungsi yang menerima HYPE, dan mencatat jumlah yang benar-benar dikirim lewat `msg.value`.
2. Membedakan tiga angka: `msg.value`, `address(this).balance`, dan catatan di storage.
3. Menerima HYPE yang dikirim tanpa memanggil fungsi, lewat `receive()`.
4. Mengirim HYPE dengan `call`, memeriksa hasilnya, dan menjelaskan apa yang terjadi kalau pemeriksaan itu dilupakan.
5. Menunjuk baris yang membuka celah reentrancy, dan menutupnya dengan urutan periksa, catat, lalu kirim.
6. Menerbitkan event dengan `indexed`, dan menjelaskan siapa yang bisa membacanya.
7. Mengunci dana berdasarkan `block.timestamp`.
8. Memanggil kontrak lain lewat interface, dan menjelaskan apa itu WHYPE serta kenapa dibutuhkan.

Hasil nyatanya `HypeJar` v2, celengan yang memegang HYPE. Serangan penutup modul 4 tidak lagi mungkin, karena angka tidak bisa diketik.

Di luar cakupan: `approve` dan `transferFrom` (modul 6), pembahasan penuh reentrancy dan reentrancy guard (modul 9), transfer antara HyperEVM dan HyperCore dari kontrak (modul 13).

## Fakta

| Fakta | Sumber | Dicek |
|---|---|---|
| HYPE adalah token gas native HyperEVM, dengan 18 desimal di mainnet dan testnet | HL/for-developers/hyperevm | 2026-12-25 |
| HyperEVM memakai hardfork Cancun tanpa blob | HL/for-developers/hyperevm | 2026-12-25 |
| Blok kecil 3 juta gas tiap 1 detik, blok besar 30 juta gas tiap 1 menit | HL/for-developers/hyperevm/dual-block-architecture | 2026-12-25 |
| Chain cocok dengan docs: dari 70 blok berurutan (54854323 sampai 54854392), 68 berbatas 3.000.000 gas dan 2 berbatas 30.000.000 gas. Kedua blok besar berjarak 60 detik | API `eth_getBlockByNumber` di https://rpc.hyperliquid.xyz/evm | 2026-12-25 |
| Docs Solidity menulis bahwa timestamp blok harus lebih besar dari blok sebelumnya | https://docs.soliditylang.org/en/v0.8.39/units-and-global-variables.html#block-and-transaction-properties | 2026-12-25 |
| Di HyperEVM tidak selalu begitu: blok kecil 54854328 dan blok besar 54854329 punya timestamp yang sama, 1798212360. Pasangan 54854389 dan 54854390 juga sama. Jangan menganggap waktu selalu bertambah di setiap blok | API `eth_getBlockByNumber` di https://rpc.hyperliquid.xyz/evm | 2026-12-25 |
| Mengirim HYPE ke `0x2222222222222222222222222222222222222222` dari HyperEVM memindahkannya ke HyperCore, ke akun milik pengirimnya (`msg.sender`). Kontrak juga bisa melakukannya | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers | 2026-12-25 |
| Kontrak di alamat sistem itu hanya menerima pengiriman tanpa data, lalu menerbitkan `Received(address indexed user, uint256 amount)`. Hash event di bytecode cocok dengan docs | API `eth_getCode` di https://rpc.hyperliquid.xyz/evm | 2026-12-25 |
| WHYPE ada di `0x5555555555555555555555555555555555555555` dan tidak bisa diubah (immutable). Kodenya sama dengan WETH di Ethereum, kecuali nama dan simbol | HL/for-developers/hyperevm/wrapped-hype | 2026-12-25 |
| Chain cocok dengan docs: `name()` "Wrapped HYPE", `symbol()` "WHYPE", `decimals()` 18. Bytecode di mainnet dan testnet sama persis | API `eth_call` dan `eth_getCode` di https://rpc.hyperliquid.xyz/evm dan https://rpc.hyperliquid-testnet.xyz/evm | 2026-12-25 |
| Fungsi WHYPE di chain: `deposit`, `withdraw`, `transfer`, `transferFrom`, `approve`, `balanceOf`, `allowance`, `totalSupply`, `name`, `symbol`, `decimals`. Selector ke-11 fungsi itu ada di bytecode | API `eth_getCode` di https://rpc.hyperliquid.xyz/evm | 2026-12-25 |
| Event WHYPE: `Deposit(address indexed dst, uint wad)`, `Withdrawal(address indexed src, uint wad)`, `Transfer`, dan `Approval`. Keempatnya muncul dalam sekitar 16 blok terakhir saat dicek | API `eth_getLogs` di https://rpc.hyperliquid.xyz/evm | 2026-12-25 |
| Mengirim HYPE langsung ke WHYPE sama dengan memanggil `deposit()`: saldo WHYPE pengirim bertambah dan `Deposit` terbit. WHYPE memakai fallback gaya lama (`function() external payable`), bukan `receive()` | HL/for-developers/hyperevm/wrapped-hype dan Diuji dengan bytecode mainnet di simulator | 2026-12-25 |
| `totalSupply()` WHYPE adalah saldo HYPE kontraknya. Di chain keduanya sama pada saat dicek | API `eth_call` dan `eth_getBalance` di https://rpc.hyperliquid.xyz/evm | 2026-12-25 |
| `withdraw` WHYPE mengirim HYPE dengan `transfer`, jadi penerima hanya mendapat 2.300 gas. Kontrak dengan `receive()` kosong berhasil. Kontrak yang menulis storage di `receive()` gagal dengan revert tanpa pesan | Diuji dengan bytecode mainnet di simulator. Kode sumber: HL/for-developers/hyperevm/wrapped-hype | 2026-12-25 |
| Fungsi tanpa `payable` menolak HYPE. `msg.value` hanya boleh dipakai di fungsi `payable` atau `internal` | https://docs.soliditylang.org/en/v0.8.39/contracts.html#receive-ether-function dan Diuji dengan solc 0.8.39 | 2026-12-25 |
| `receive() external payable` dijalankan saat data panggilan kosong. Ditulis tanpa kata `function`, tanpa argumen, dan tanpa nilai kembali | https://docs.soliditylang.org/en/v0.8.39/contracts.html#receive-ether-function | 2026-12-25 |
| Tanpa `receive()` dan tanpa fallback `payable`, kontrak menolak pengiriman HYPE biasa | https://docs.soliditylang.org/en/v0.8.39/contracts.html#receive-ether-function | 2026-12-25 |
| HYPE tetap bisa masuk tanpa menjalankan kode penerima, misalnya lewat `selfdestruct`. Terukur: kontrak v2 menerima 1 HYPE dengan cara ini dan `totalSimpanan` tetap 0 | https://docs.soliditylang.org/en/v0.8.39/security-considerations.html#sending-and-receiving-ether dan Diuji di simulator | 2026-12-25 |
| Sejak Cancun, `selfdestruct` tidak lagi menghapus kontrak kecuali di transaksi yang sama dengan pembuatannya, tetapi saldonya tetap dikirim | https://eips.ethereum.org/EIPS/eip-6780 | 2026-12-25 |
| `call` mengembalikan `(bool, bytes)` dan tidak ikut revert saat penerima gagal | https://docs.soliditylang.org/en/v0.8.39/types.html#members-of-addresses | 2026-12-25 |
| `transfer` dan `send` hanya meneruskan 2.300 gas, sudah deprecated, dan dijadwalkan dihapus | https://docs.soliditylang.org/en/v0.8.39/units-and-global-variables.html#members-of-address-types | 2026-12-25 |
| `call` ke alamat tanpa kode berhasil, karena itu cara kerja pengiriman ke wallet biasa. Alamat yang salah ketik juga "berhasil" | https://docs.soliditylang.org/en/v0.8.39/control-structures.html#error-handling-assert-require-revert-and-exceptions dan Diuji di simulator | 2026-12-25 |
| Panggilan lewat interface memeriksa dulu apakah ada kode di alamat itu, dan revert kalau kosong | https://docs.soliditylang.org/en/v0.8.39/control-structures.html#external-function-calls dan Diuji di simulator | 2026-12-25 |
| `x.f{value: n}()` mengirim `n` wei bersama panggilan. Fungsi tujuannya harus `payable` | https://docs.soliditylang.org/en/v0.8.39/control-structures.html#external-function-calls | 2026-12-25 |
| Pengiriman HYPE bisa menjalankan kode penerima, dan kode itu bisa memanggil balik. Urutan checks-effects-interactions menutup celah ini | https://docs.soliditylang.org/en/v0.8.39/security-considerations.html#reentrancy | 2026-12-25 |
| Event disimpan di log transaksi dan tidak bisa dibaca kontrak. Maksimal tiga parameter `indexed` | https://docs.soliditylang.org/en/v0.8.39/contracts.html#events | 2026-12-25 |
| Event dari panggilan yang revert ikut hilang | Diuji di simulator | 2026-12-25 |
| `block.timestamp` adalah detik sejak 1 Januari 1970. Nilainya sama selama satu transaksi | https://docs.soliditylang.org/en/v0.8.39/units-and-global-variables.html#block-and-transaction-properties dan Diuji di simulator | 2026-12-25 |
| `1 days` hanyalah angka 86400. `365 days` bernilai 31536000 | https://docs.soliditylang.org/en/v0.8.39/units-and-global-variables.html#time-units dan Diuji di simulator | 2026-12-25 |
| `transfer` di ERC-20 mengembalikan `bool`, dan pemanggil wajib menangani `false` | https://eips.ethereum.org/EIPS/eip-20 | 2026-12-25 |
| ERC-4626 mensyaratkan aset berupa token ERC-20, jadi `HypeJar` di modul 6 memakai WHYPE | https://eips.ethereum.org/EIPS/eip-4626 | 2026-12-25 |

## Alur pelajaran

| Bagian | Isi | Interaksi |
|---|---|---|
| 1. HYPE ikut di dalam panggilan | `payable`, `msg.value`, `address(this).balance`, HYPE kembali saat revert | Kuis 1, Penjelajah `KotakTip` langkah 1-4 |
| 2. Pintu tanpa nama dan catatan untuk dunia luar | `receive()`, event, `emit`, `indexed` | `KotakTip` langkah 5, kuis 2 dan 3, lalu **lab 1** |
| 3. Mengirim berarti menyerahkan kendali | `call`, `(bool ok, )`, `transfer` yang ditinggalkan, urutan periksa-catat-kirim | Penjelajah `Pengantar`, kuis 4, visual, kuis 5, lalu **lab 2** |
| 4. Waktu dan kontrak lain | `block.timestamp`, `days`, interface, `{value: ...}`, WHYPE | Kuis 6, Penjelajah `WhypeMini`, kuis 7, lalu **lab 3** |
| 5. Jalankan celenganmu | `HypeJar` v2 lengkap, saldo kontrak dan catatan yang bisa berbeda, wawancara | Penjelajah `HypeJar` v2 |

Pembuka: ingatkan serangan modul 4. Budi mengetik angka raksasa dan mengunci setoran semua orang. Sekarang jumlahnya tidak lagi diketik.

### Sintaks yang harus sudah muncul sebelum lab

Contoh di pelajaran memakai kontrak lain, supaya jawaban lab tidak terbuka.

| Lab | Sintaks | Diperkenalkan lewat |
|---|---|---|
| 1 | `function f() external payable`, `msg.value`, `address(this).balance` | `KotakTip.beriTip`, `intip` |
| 1 | `receive() external payable { ... }`, tanpa `function` | `KotakTip.receive` |
| 1 | `event E(address indexed a, uint256 b);` dan `emit E(a, b);` | `TipMasuk` |
| 2 | `(bool ok, ) = alamat.call{value: jumlah}("");`, termasuk arti koma dan `""` | `Pengantar.antar` |
| 2 | `if (!ok) revert Error(...)` | `Pengantar.antar` |
| 2 | Fungsi `internal` yang memanggil keluar | Sudah dikenal dari modul 4, diulang satu kalimat |
| 3 | `block.timestamp`, `7 days`, membandingkan waktu | Cuplikan `Undian` di bawah |
| 3 | `interface I { function f() external payable; }`, tanpa isi fungsi | Cuplikan `IKotakTip` di bawah |
| 3 | `I constant X = I(0x...);` dan `X.f{value: jumlah}();` | Cuplikan `IKotakTip` di bawah |
| 3 | `if (!X.transfer(...)) revert ...` | Bagian WHYPE, setelah `WhypeMini` |

Cuplikan untuk bagian 4:

```solidity
uint256 public tutupPada = block.timestamp + 3 days;

function ikut() external {
    if (block.timestamp >= tutupPada) revert SudahTutup(tutupPada);
    peserta += 1;
}
```

```solidity
interface IKotakTip {
    function beriTip() external payable;
}

contract Penggemar {
    IKotakTip public constant KOTAK = IKotakTip(0x1111111111111111111111111111111111111111);

    function teruskan() external payable {
        KOTAK.beriTip{value: msg.value}();
    }
}
```

Visual bagian 3 memakai `try ... {} catch {}`. Modul 4 baru menyebut namanya, jadi jelaskan satu kalimat di dekat kodenya. Lab tidak membutuhkannya.

### Perbandingan dengan Python, dan batasnya

| Python | Solidity | Di mana menyesatkan |
|---|---|---|
| Endpoint FastAPI menerima `{"jumlah": 5}` | `msg.value` | Angka di body hanya pengakuan. `msg.value` diisi EVM setelah HYPE-nya berpindah, jadi tidak bisa dipalsukan |
| Endpoint yang menolak body tak dikenal | Fungsi tanpa `payable` | Penolakannya otomatis dan mengembalikan HYPE. Tidak ada uang yang tersangkut di tengah |
| Route bawaan untuk `POST /` | `receive()` | Tidak bisa menerima argumen, dan pengirim bisa membatasi gasnya sampai 2.300 |
| `requests.post(url)` tanpa `raise_for_status()` | `call` tanpa memeriksa `ok` | Sama-sama gagal tanpa suara. Bedanya, di sini catatanmu sudah berubah dan tidak ada retry otomatis |
| `await` di tengah fungsi, state bisa berubah sebelum lanjut | `call` ke alamat lain | Paling mirip dengan reentrancy. Bedanya, yang berjalan selama kamu "menunggu" adalah kode pilihan penerima, dan ia bisa memanggil fungsimu lagi |
| `logging.info(...)` | `emit` | Log Python tetap ada setelah exception. Event hilang saat revert. Kontrak juga tidak bisa membaca event-nya sendiri |
| Index di kolom database | `indexed` | Hanya mempercepat pencarian dari luar chain. Tidak bisa di-query dari Solidity |
| `time.time()` | `block.timestamp` | Nilainya milik blok, jadi tidak bergerak selama transaksi. Dua blok bisa punya nilai yang sama |
| `asyncio.sleep`, cron | tidak ada | Kontrak tidak bangun sendiri. Kunci "terbuka" hanya berarti panggilan berikutnya tidak ditolak |
| `typing.Protocol` | `interface` | Tidak ada pemeriksaan bahwa alamat itu benar-benar punya fungsinya. Alamat yang salah baru ketahuan saat dipanggil |

### Pesan compiler untuk bagian "rusak"

| Kode | Pesan solc 0.8.39 |
|---|---|
| `msg.value` di fungsi `external` tanpa `payable` | `"msg.value" and "callvalue()" can only be used in payable public functions. Make the function "payable" or use an internal function to avoid this error.` |
| `receive() external {}` | `Receive ether function must be payable, but is "nonpayable".` |
| `function receive() external payable {}` | Peringatan: `This function is named "receive" but is not the receive function of the contract.` Tetap di-compile |
| `E(1);` tanpa `emit` | `Event invocations have to be prefixed by "emit".` |
| `(bool ok) = a.call{value: 1}("");` | `Different number of components on the left hand side (1) than on the right hand side (2).` |
| `a.call{value: 1}("");` tanpa menampung hasil | Peringatan: `Return value of low-level calls not used.` |
| `penerima.transfer(1)` pada `address payable` | Peringatan: `'transfer' is deprecated and scheduled for removal. Use 'call{value: <amount>}("")' instead.` |
| `this.balance` | `Member "balance" not found or not visible after argument-dependent lookup in contract A. Use "address(this).balance" to access this address member.` |
| `{value: 1}` ke fungsi interface tanpa `payable` | `Cannot set option "value" on a non-payable function type.` |

Compiler menyebut "ether" untuk token native. Di HyperEVM artinya HYPE. Jelaskan sekali di bagian 1.

## HypeJar v2

Bentuk akhir setelah lab 3. Lulus semua tes di bawah, tanpa peringatan compiler.

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Bagian WHYPE yang dipakai HypeJar. Nama fungsinya mengikuti kontrak aslinya.
interface IWHYPE {
    function deposit() external payable;
    function transfer(address dst, uint256 wad) external returns (bool);
}

/// Celengan yang memegang HYPE sungguhan. Setiap angka di catatan didukung HYPE di kontrak ini.
contract HypeJar {
    struct Celengan {
        uint256 saldo;
        uint256 target;
        uint256 bukaPada;
        bool terdaftar;
    }

    uint256 public constant BPS = 10_000;
    uint256 public constant KUNCI_MAKS = 365 days;
    IWHYPE public constant WHYPE = IWHYPE(0x5555555555555555555555555555555555555555);

    string public nama;
    address public pemilik;
    bool public dijeda;
    uint256 public totalSimpanan;
    mapping(address penabung => Celengan) private _celengan;
    address[] public daftarPenabung;

    event Disetor(address indexed penabung, uint256 jumlah);
    event Ditarik(address indexed penabung, uint256 jumlah);
    event Dikunci(address indexed penabung, uint256 bukaPada);

    error BukanPemilik(address pemanggil);
    error SedangDijeda();
    error JumlahNol();
    error SaldoKurang(uint256 tersedia, uint256 diminta);
    error KirimGagal(address penerima, uint256 jumlah);
    error MasihTerkunci(uint256 bukaPada);
    error KunciTerlaluLama(uint256 maksimum, uint256 diminta);

    modifier hanyaPemilik() {
        if (msg.sender != pemilik) revert BukanPemilik(msg.sender);
        _;
    }

    constructor(string memory nama_) {
        nama = nama_;
        pemilik = msg.sender;
    }

    /// HYPE yang dikirim tanpa memanggil fungsi dicatat sebagai setoran pengirimnya.
    receive() external payable {
        _catatSetoran(msg.sender, msg.value);
    }

    /// Menyetor HYPE yang dikirim bersama panggilan ini.
    function setor() external payable {
        _catatSetoran(msg.sender, msg.value);
    }

    /// Menarik HYPE. Tetap bisa dipakai saat setoran dijeda.
    function tarik(uint256 jumlah) external {
        _catatPenarikan(msg.sender, jumlah);
        _kirim(msg.sender, jumlah);
    }

    /// Menarik dalam bentuk WHYPE, untuk penerima yang tidak bisa menerima HYPE langsung.
    function tarikSebagaiWhype(uint256 jumlah) external {
        _catatPenarikan(msg.sender, jumlah);
        WHYPE.deposit{value: jumlah}();
        if (!WHYPE.transfer(msg.sender, jumlah)) revert KirimGagal(msg.sender, jumlah);
    }

    /// Mengunci celengan pemanggil selama `lama` detik dari sekarang. Bisa diperpanjang, tidak bisa dipersingkat.
    function kunci(uint256 lama) external {
        if (lama > KUNCI_MAKS) revert KunciTerlaluLama(KUNCI_MAKS, lama);
        Celengan storage c = _celengan[msg.sender];
        uint256 bukaPada = block.timestamp + lama;
        if (bukaPada < c.bukaPada) revert MasihTerkunci(c.bukaPada);
        c.bukaPada = bukaPada;
        emit Dikunci(msg.sender, bukaPada);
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

    /// Waktu buka dalam detik Unix. 0 berarti belum pernah dikunci.
    function bukaPadaDari(address penabung) external view returns (uint256) {
        return _celengan[penabung].bukaPada;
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
        emit Disetor(penabung, jumlah);
    }

    function _catatPenarikan(address penabung, uint256 jumlah) internal {
        if (jumlah == 0) revert JumlahNol();
        Celengan storage c = _celengan[penabung];
        if (block.timestamp < c.bukaPada) revert MasihTerkunci(c.bukaPada);
        uint256 tersedia = c.saldo;
        if (jumlah > tersedia) revert SaldoKurang(tersedia, jumlah);
        c.saldo = tersedia - jumlah;
        totalSimpanan -= jumlah;
        emit Ditarik(penabung, jumlah);
    }

    function _kirim(address penerima, uint256 jumlah) internal {
        (bool ok, ) = penerima.call{value: jumlah}("");
        if (!ok) revert KirimGagal(penerima, jumlah);
    }

    function _bps(uint256 bagian, uint256 keseluruhan) internal pure returns (uint256) {
        if (keseluruhan == 0) return 0;
        return bagian * BPS / keseluruhan;
    }
}
```

### Kenapa bentuknya begini

- **Dua pintu masuk, satu aturan.** `setor()` dan `receive()` memanggil `_catatSetoran`. Event terbit di sana, jadi tidak ada setoran yang luput.
- **Dua pintu keluar, satu aturan.** Kunci waktu diperiksa di `_catatPenarikan`, bukan di `tarik`. Pintu baru otomatis ikut terkunci.
- **Catat dulu, baru kirim.** `tarik` dan `tarikSebagaiWhype` menyelesaikan catatan sebelum memanggil alamat lain.
- **`KirimGagal` membatalkan semuanya.** Catatan yang sudah berkurang dan event `Ditarik` ikut kembali.
- **`tarikSebagaiWhype` menyelesaikan masalah nyata.** Kontrak tanpa `receive()` bisa menyetor lewat `setor()`, tetapi tidak bisa menerima HYPE. Tanpa jalan ini dananya tersangkut.
- **Kunci diatur penabungnya sendiri.** Pemilik tidak bisa mengunci dana orang. Kunci tidak bisa dipersingkat, karena kunci yang bisa dibuka kapan saja tidak menahan apa pun.
- **`KUNCI_MAKS` mencegah salah ketik permanen.** Tanpa batas, `kunci(604800000)` (milidetik, kebiasaan JavaScript) mengunci lebih dari 19 tahun.
- **Alamat WHYPE ditulis sebagai konstanta.** Alamatnya sama di mainnet dan testnet, dan kontraknya tidak bisa diubah.
- **`address(this).balance` tidak pernah dipakai untuk mencatat.** HYPE bisa masuk tanpa menjalankan `receive()`. Yang dijamin hanya saldo kontrak tidak kurang dari `totalSimpanan`.

Batas yang perlu diakui di pelajaran: `receive()` di v2 menulis storage (75.520 gas untuk penabung baru di simulator). Pengirim yang memakai `transfer`, termasuk `WHYPE.withdraw`, tidak bisa mengirim ke sini. Sudah diuji: `transfer` ke v2 gagal, `call` berhasil.

### Yang berubah di modul 6

| Bagian v2 | Modul 6 (share) |
|---|---|
| Aset HYPE native | Menjadi WHYPE, karena ERC-4626 mensyaratkan token ERC-20 |
| `setor()` | Tetap sebagai kemudahan: membungkus HYPE menjadi WHYPE, lalu mencetak share. Pintu standarnya `deposit(assets, receiver)`, yang butuh `approve` |
| `receive()` | Harus membedakan pengirim. HYPE dari WHYPE (hasil `withdraw`) tidak boleh dicatat sebagai setoran, dan harus selesai dalam 2.300 gas |
| `tarik(uint256)` | `WHYPE.withdraw`, lalu `_kirim` |
| `tarikSebagaiWhype` | Digantikan `withdraw(assets, receiver, owner)` standar |
| Interface `IWHYPE` | Ditambah `approve`, `transferFrom`, `balanceOf`, dan `withdraw`. Sebagian besar berasal dari `IERC20` milik OpenZeppelin |
| `Disetor`, `Ditarik` | Digantikan `Deposit` dan `Withdraw` milik ERC-4626 |
| Kunci waktu | Perlu keputusan. Share bisa dipindahkan ke alamat lain, jadi kunci per penabung bisa dilewati kecuali transfer share ikut ditahan |
| `saldo` di struct | Dihitung dari share. `target` dan `bukaPada` tetap per alamat |

## Lab

Aturan untuk ketiganya:

- Kode awal lab 1 adalah solusi lab 3 modul 4. Lab 2 dan 3 dimulai dari solusi lab sebelumnya.
- Tes memanggil kontrak pelajar lewat `call` dengan `abi.encodeWithSignature(...)`. Kode awal lab 1 belum `payable`, dan dengan cara ini tes tetap bisa di-compile.
- Error dibandingkan lewat `abi.encodeWithSignature`, sama seperti modul 4.
- Pesan gagal berbentuk "seharusnya X, ternyata Y" dan menyebut pelakunya: Ani, Budi, Citra, atau Dodi.
- Pengguna lain adalah kontrak pembantu di `tes.sol`. Pen-deploy `HypeJar` adalah kontrak tes.
- `Vm` di `tes.sol` memakai nama dan alamat cheatcode Foundry, sehingga file yang sama bisa dipindah ke modul 8. Pelajar tidak perlu memahaminya sekarang. Cukup satu kalimat di pelajaran: "tes bisa memajukan waktu dan membaca event, kontrakmu tidak".

### Lab 1: `lab/1-terima-hype/`

Kode awal: `HypeJar` v1 utuh. Bagian yang berbeda:

```solidity
    // TODO 2: deklarasikan event Disetor, dengan alamat penabung yang bisa dicari dan jumlahnya.

    // TODO 3: terima HYPE yang dikirim tanpa memanggil fungsi, dan catat sebagai setoran pengirimnya.

    /// Menyetor HYPE yang dikirim bersama panggilan ini.
    function setor() external {
        // TODO 1: buat fungsi ini bisa menerima HYPE, lalu catat jumlah yang benar-benar dikirim.
    }

    /// Baru mencatat. HYPE-nya belum dikirim, itu tugas lab 2.
    function tarik(uint256 jumlah) external {
        _catatPenarikan(msg.sender, jumlah);
    }

    function _catatSetoran(address penabung, uint256 jumlah) internal {
        // ... sama seperti v1 ...
        totalSimpanan += jumlah;
        // TODO 2: terbitkan event Disetor.
    }
```

Nama dan tipe event ditulis persis di soal: `Disetor(address penabung, uint256 jumlah)`.

| Fungsi | Perilaku |
|---|---|
| `setor()` | Mencatat `msg.value` atas nama pemanggil. Tanpa HYPE revert `JumlahNol()`, saat dijeda revert `SedangDijeda()` |
| Kirim HYPE langsung | Diperlakukan sama dengan `setor()` |
| `Disetor` | Terbit satu kali per setoran, dari pintu mana pun. Isinya jumlah setoran, bukan saldo |

| Tes | Memeriksa |
|---|---|
| `testSetorMencatatHypeYangDikirim` | 2 lalu 3 HYPE: saldo Ani 5, isi kontrak 5 |
| `testSetorTanpaHypeDitolak` | `JumlahNol()` |
| `testKirimLangsungTercatat` | 4 HYPE langsung: saldo Ani 4, penabung terdaftar 1 |
| `testCatatanSamaDenganIsiKontrak` | Ani 5 lewat `setor()`, Budi 7 langsung: `totalSimpanan` sama dengan saldo HYPE kontrak |
| `testJedaMenahanKeduaPintu` | Keduanya ditolak `SedangDijeda()`, isi kontrak tetap 0 |
| `testEventDisetorDariKeduaPintu` | Setoran 2 dan 3 dari Ani, 1 langsung dari Budi: masing-masing satu event, alamat `indexed`, jumlah benar |

Kode awal gagal di keenam tes. Selama `setor()` belum `payable`, pesannya hanya "revert tanpa pesan", jadi petunjuk pertama harus mengarahkan ke `payable`.

| File | Kesalahan | Tes yang menangkap |
|---|---|---|
| `salah-saldo-kontrak` | Mencatat `address(this).balance`. Setoran pertama terlihat benar | `testSetorMencatat...` (7, seharusnya 5), `testEvent...` |
| `salah-jumlah-diketik` | `setor(uint256 jumlah)` dibuat `payable`, tetapi yang dicatat tetap angka ketikan | Lima tes |
| `salah-tanpa-receive` | `receive()` tidak dibuat | Empat tes |
| `salah-receive-kosong` | `receive() external payable {}`. HYPE masuk tanpa pemilik | Empat tes |
| `salah-receive-memanggil-diri` | `this.setor{value: msg.value}()`. Pemanggilnya menjadi `HypeJar` sendiri | `testKirimLangsung...`, `testCatatan...`, `testEvent...` |
| `salah-lupa-emit` | Event dideklarasikan, tidak diterbitkan | `testEvent...` |
| `salah-event-tanpa-indexed` | `penabung` tidak `indexed` | `testEvent...` |
| `salah-event-berisi-saldo` | Event berisi saldo baru, bukan jumlah setoran | `testEvent...` |
| `salah-selisih-saldo` | Mencatat `address(this).balance - totalSimpanan`. Salah kalau ada HYPE yang masuk paksa | `testSetorMencatat...` |
| `salah-receive-menyalin-aturan` | Aturan disalin ke `receive()`, `JumlahNol` lupa | `testKirimLangsung...` |
| `salah-event-hanya-di-setor` | `emit` ditaruh di `setor()`, sehingga `receive()` tidak menerbitkan apa pun | `testEvent...` |

`msg.value` di fungsi tanpa `payable` tidak bisa menjadi file `salah-`, karena compiler menolaknya.

**Rusak.** Ganti `msg.value` di `setor()` menjadi `address(this).balance`, tebak tes mana yang gagal, lalu jalankan.

Cek hasil: `testSetorMencatatHypeYangDikirim` gagal dengan saldo 7, seharusnya 5. `testEventDisetorDariKeduaPintu` gagal dengan jumlah 5, seharusnya 3. Saat fungsi mulai berjalan, HYPE yang dikirim sudah masuk ke saldo kontrak. Setoran pertama benar hanya karena kontraknya masih kosong.

### Lab 2: `lab/2-kirim-hype/`

Kode awal: solusi lab 1. Bagian yang berbeda:

```solidity
    // TODO 1: deklarasikan event Ditarik(penabung, jumlah). Bentuknya sama dengan Disetor.

    // TODO 2: deklarasikan error KirimGagal(penerima, jumlah).

    /// Menarik HYPE. Tetap bisa dipakai saat setoran dijeda.
    function tarik(uint256 jumlah) external {
        // TODO 3: panggil _kirim di tempat yang benar.
        _catatPenarikan(msg.sender, jumlah);
    }

    function _catatPenarikan(address penabung, uint256 jumlah) internal {
        // ... sama seperti v1 ...
        totalSimpanan -= jumlah;
        // TODO 1: terbitkan event Ditarik.
    }

    function _kirim(address penerima, uint256 jumlah) internal {
        // TODO 2: kirim HYPE dengan call, dan tolak kalau pengirimannya gagal.
    }
```

| Fungsi | Perilaku |
|---|---|
| `tarik(uint256)` | Memeriksa, mencatat, lalu mengirim HYPE ke pemanggil |
| `_kirim` | `KirimGagal(penerima, jumlah)` kalau penerima menolak. Tidak membatasi gas penerima |
| `Ditarik` | Terbit satu kali per penarikan |

Persiapan tes: Ani menyetor 5 HYPE, Budi 7 HYPE.

| Tes | Memeriksa |
|---|---|
| `testTarikMengirimHype` | Ani menarik 2: 2 HYPE di tangan Ani, saldo 3, isi kontrak 10, sama dengan `totalSimpanan` |
| `testPenerimaTanpaReceiveDitolak` | Citra (kontrak tanpa `receive()`) mendapat `KirimGagal(Citra, 1e18)`. Saldonya tetap 3 |
| `testCatatanSudahBenarSaatHypeTiba` | Di dalam `receive()` milik Ani, `saldoDari(Ani)` sudah 3 dan `totalSimpanan` sudah 10 |
| `testPenarikBerulangHanyaDapatMiliknya` | Dodi menyetor 1, lalu menarik lagi setiap kali HYPE tiba. Ia tetap hanya mendapat 1, isi kontrak tetap 12 |
| `testPenolakanLamaTetapBerlaku` | `SaldoKurang`, `JumlahNol`, dan penarikan saat dijeda. Sudah lulus sejak kode awal |
| `testEventDitarik` | Satu event, alamat `indexed`, jumlah benar |

| File | Kesalahan | Tes yang menangkap |
|---|---|---|
| `salah-lupa-cek-hasil` | Hasil `call` diabaikan. Compiler memberi peringatan | `testPenerimaTanpaReceive...` |
| `salah-pulihkan-diam-diam` | Saat gagal, saldo dikembalikan tanpa revert. Transaksi tampak berhasil | `testPenerimaTanpaReceive...` |
| `salah-kirim-di-tengah` | `_kirim` di dalam `_catatPenarikan`, di antara pemeriksaan dan pengurangan saldo. Dodi membawa pulang 13 HYPE | `testCatatanSudahBenar...`, `testPenarikBerulang...` |
| `salah-kirim-sebelum-catat` | `_kirim` dipanggil sebelum `_catatPenarikan`. Lihat catatan di bawah | `testCatatanSudahBenar...` |
| `salah-pakai-transfer` | `payable(penerima).transfer(jumlah)`. Penerima yang menulis storage kehabisan gas | Lima tes |
| `salah-kirim-seluruh-saldo` | `value: address(this).balance` | `testTarikMengirim...`, `testPenarikBerulang...` |
| `salah-kirim-ke-tx-origin` | HYPE dikirim ke pemulai transaksi, bukan pemanggil | Empat tes |
| `salah-lupa-emit` | `Ditarik` tidak diterbitkan | `testEventDitarik` |

Catatan tentang `salah-kirim-sebelum-catat`: urutannya terbalik, tetapi Dodi tidak bisa mencuri, karena `_catatPenarikan` memeriksa ulang saldo setelah pengiriman dan menggagalkan kelebihannya. Tetap salah: selama HYPE dikirim, siapa pun yang membaca `saldoDari` mendapat angka lama. Pembahasan lanjutannya (read-only reentrancy) di modul 9.

**Rusak.** Dua percobaan, tebak dulu keduanya:

1. Tukar dua baris di `tarik`, sehingga `_kirim` dipanggil lebih dulu.
2. Hapus `_kirim` dari `tarik`. Panggil `_kirim(penabung, jumlah);` di `_catatPenarikan`, tepat di atas `c.saldo = tersedia - jumlah;`.

Cek hasil:

1. Hanya `testCatatanSudahBenarSaatHypeTiba` yang gagal: saldo yang terlihat 5, seharusnya 3. Dodi tetap mendapat 1, karena pemeriksaan saldo berjalan setelah pengiriman.
2. `testPenarikBerulangHanyaDapatMiliknya` ikut gagal: Dodi mendapat 13 HYPE dari setoran 1. Setiap panggilan ulang membaca saldo yang belum dikurangi, lalu semuanya menulis `tersedia - jumlah` yang sama, yaitu 0.

### Lab 3: `lab/3-kunci-dan-whype/`

Kode awal: solusi lab 2, ditambah field `bukaPada` di struct, konstanta `KUNCI_MAKS` dan `WHYPE`, `bukaPadaDari`, event `Dikunci`, serta error `MasihTerkunci` dan `KunciTerlaluLama`. Bagian yang dikosongkan:

```solidity
interface IWHYPE {
    function deposit() external payable;
    // TODO 3: deklarasikan transfer(address dst, uint256 wad) yang mengembalikan bool.
}

    /// Menarik dalam bentuk WHYPE, untuk penerima yang tidak bisa menerima HYPE langsung.
    function tarikSebagaiWhype(uint256 jumlah) external {
        // TODO 4: catat penarikan, bungkus HYPE menjadi WHYPE, lalu kirim WHYPE-nya ke pemanggil.
    }

    /// Mengunci celengan pemanggil selama `lama` detik dari sekarang. Bisa diperpanjang, tidak bisa dipersingkat.
    function kunci(uint256 lama) external {
        // TODO 1: tolak kalau lama lebih dari KUNCI_MAKS.
        // Hitung waktu buka dari waktu sekarang, tolak kalau lebih cepat dari kunci yang ada, lalu simpan.
        // Terakhir, terbitkan Dikunci.
    }

    function _catatPenarikan(address penabung, uint256 jumlah) internal {
        if (jumlah == 0) revert JumlahNol();
        Celengan storage c = _celengan[penabung];
        // TODO 2: tolak kalau waktu buka belum tiba.
        // ... sama seperti lab 2 ...
    }
```

| Fungsi | Perilaku |
|---|---|
| `kunci(uint256 lama)` | `KunciTerlaluLama(KUNCI_MAKS, lama)` di atas 365 hari. `MasihTerkunci(bukaPada lama)` kalau hasilnya lebih cepat dari kunci yang ada |
| Semua penarikan | `MasihTerkunci(bukaPada)` sebelum waktunya. Terbuka tepat pada detik `bukaPada` |
| Setoran | Tidak terpengaruh kunci |
| `tarikSebagaiWhype(uint256)` | Aturannya sama dengan `tarik`. Penerima mendapat WHYPE, dan tidak ada WHYPE tertinggal di `HypeJar` |

Persiapan tes: Ani 5 HYPE, Budi 7 HYPE, waktu mulai 2026-12-25 00:00:00 UTC (1798156800).

| Tes | Memeriksa |
|---|---|
| `testKunciMenahanPenarikan` | Kunci 7 hari: `bukaPadaDari` benar, `tarik` ditolak dengan waktu buka. Budi tetap bisa menarik, Ani tetap bisa menyetor |
| `testTerbukaTepatPadaWaktunya` | Satu detik sebelumnya ditolak, tepat waktunya berhasil |
| `testKunciHanyaBisaDiperpanjang` | 7 hari ke 1 hari ditolak, ke 30 hari berhasil |
| `testLamaKunciDibatasi` | 365 hari + 1 detik ditolak, tepat 365 hari berhasil |
| `testTarikSebagaiWhype` | Citra tanpa `receive()` mendapat 2 WHYPE. WHYPE di `HypeJar` 0, saldo Citra 1, `totalSimpanan` sama dengan isi kontrak |
| `testKunciBerlakuUntukSemuaJalanKeluar` | `tarikSebagaiWhype` ditolak saat terkunci |
| `testEventDikunci` | `Dikunci` terbit satu kali dan berisi waktu buka, bukan lamanya |

Kode awal gagal di ketujuh tes.

| File | Kesalahan | Tes yang menangkap |
|---|---|---|
| `salah-kunci-hanya-di-tarik` | Kunci diperiksa di `tarik`, jadi bisa dilewati lewat WHYPE. Paling penting di lab ini | `testKunciBerlaku...` |
| `salah-batas-waktu` | `<=`, terlambat satu detik | `testTerbukaTepat...` |
| `salah-bisa-dipersingkat` | Kunci baru selalu menimpa | `testKunciHanya...` |
| `salah-simpan-lamanya` | Menyimpan `lama`, bukan `block.timestamp + lama` | Lima tes |
| `salah-kunci-memory` | Struct `memory`, kuncinya tidak tersimpan (mengulang modul 4) | Empat tes |
| `salah-batas-kunci-sama` | `<=` saat membandingkan dengan kunci lama, sehingga waktu buka yang sama ditolak | `testKunciHanya...` |
| `salah-event-berisi-lama` | `Dikunci` berisi `lama`, bukan `bukaPada` | `testEventDikunci` |
| `salah-whype-sebelum-catat` | WHYPE dikirim dulu, baru dicatat | `testTarikSebagai...` |
| `salah-tanpa-batas` | `KUNCI_MAKS` tidak dipakai | `testLamaKunci...` |
| `salah-whype-tanpa-value` | `WHYPE.deposit()` tanpa `{value: jumlah}`. `transfer` sesudahnya gagal | `testTarikSebagai...` |
| `salah-whype-tidak-diteruskan` | WHYPE tertinggal di `HypeJar` | `testTarikSebagai...` |
| `salah-whype-tanpa-catat` | Tidak memanggil `_catatPenarikan` | `testTarikSebagai...`, `testKunciBerlaku...` |

**Rusak.** Pindahkan pemeriksaan kunci dari `_catatPenarikan` ke awal `tarik`. Tebak berapa tes yang gagal.

Cek hasil: hanya `testKunciBerlakuUntukSemuaJalanKeluar`. `tarik` tetap terkunci, tetapi `tarikSebagaiWhype` menjadi jalan memutar. Aturan yang dijaga di satu pintu tidak menjaga pintu lain.

## Visual

### Kontrak contoh untuk Penjelajah

Semua langkah dan hasil di bawah berasal dari simulator. Saldo awal setiap akun 10.000 HYPE.

#### Kontrak A: `KotakTip`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Kotak tip. Siapa pun bisa mengirim HYPE ke sini. Belum ada cara mengeluarkannya.
contract KotakTip {
    uint256 public totalTip;
    mapping(address pengirim => uint256) public tipDari;

    event TipMasuk(address indexed pengirim, uint256 jumlah);

    error SengajaGagal(uint256 saldoSementara);

    receive() external payable {
        _catat();
    }

    function beriTip() external payable {
        _catat();
    }

    function intip() external payable returns (uint256 dikirim, uint256 isiKontrak) {
        _catat();
        return (msg.value, address(this).balance);
    }

    function tipLaluGagal() external payable {
        _catat();
        revert SengajaGagal(address(this).balance);
    }

    function _catat() internal {
        tipDari[msg.sender] += msg.value;
        totalTip += msg.value;
        emit TipMasuk(msg.sender, msg.value);
    }
}
```

| # | Akun | Panggilan | Hasil | Sesudahnya | Pelajaran |
|---|---|---|---|---|---|
| 1 | Ani | `beriTip()` + 2 HYPE | berhasil, event `TipMasuk(Ani, 2e18)` | Isi kontrak 2, Ani 9.998 | HYPE berpindah bersama panggilan |
| 2 | Budi | `intip()` + 3 HYPE | `dikirim` 3e18, `isiKontrak` 5e18 | Isi kontrak 5, Budi 9.997 | Kiriman sudah masuk sebelum baris pertama berjalan |
| 3 | Budi | `beriTip()` + 0 HYPE | berhasil, event berjumlah 0 | Tidak berubah | `payable` berarti boleh, bukan wajib. Karena itu `HypeJar` butuh `JumlahNol` |
| 4 | Citra | `tipLaluGagal()` + 4 HYPE | `SengajaGagal(9e18)`, tanpa event | Isi kontrak 5, Citra tetap 10.000 | Revert mengembalikan HYPE, catatan, dan event sekaligus |
| 5 | Citra | Kirim 1 HYPE langsung | berhasil, event `TipMasuk(Citra, 1e18)` | Isi kontrak 6, Citra 9.999 | `receive()` berjalan tanpa nama fungsi |

Langkah 5 butuh permintaan 4.

#### Kontrak B: `Pengantar`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// Kontrak tanpa receive() dan tanpa fungsi payable.
contract RumahTanpaPintu {}

/// Mengantar HYPE dari isinya sendiri.
contract Pengantar {
    RumahTanpaPintu public rumah = new RumahTanpaPintu();
    uint256 public tercatatTerkirim;

    event Terkirim(address indexed tujuan, uint256 jumlah);

    error KirimGagal(address tujuan, uint256 jumlah);

    function isi() external payable {}

    function antar(address tujuan, uint256 jumlah) external {
        tercatatTerkirim += jumlah;
        (bool ok, ) = tujuan.call{value: jumlah}("");
        if (!ok) revert KirimGagal(tujuan, jumlah);
        emit Terkirim(tujuan, jumlah);
    }

    function antarKeRumahA(uint256 jumlah) external {
        tercatatTerkirim += jumlah;
        address(rumah).call{value: jumlah}("");
        emit Terkirim(address(rumah), jumlah);
    }

    function antarKeRumahB(uint256 jumlah) external {
        tercatatTerkirim += jumlah;
        (bool ok, ) = address(rumah).call{value: jumlah}("");
        if (!ok) revert KirimGagal(address(rumah), jumlah);
        emit Terkirim(address(rumah), jumlah);
    }
}
```

| # | Akun | Panggilan | Hasil | Sesudahnya | Pelajaran |
|---|---|---|---|---|---|
| 1 | Ani | `isi()` + 10 HYPE | berhasil | Isi kontrak 10 | Persiapan |
| 2 | Ani | `antar(Budi, 2 ether)` | berhasil, event `Terkirim` | Isi kontrak 8, Budi 10.002, `tercatatTerkirim` 2e18 | Wallet biasa selalu bisa menerima |
| 3 | Ani | `antarKeRumahA(3 ether)` | berhasil, event `Terkirim` 3e18 | Isi kontrak **tetap 8**, `tercatatTerkirim` 5e18 | Catatan dan event berbohong |
| 4 | Ani | `antarKeRumahB(3 ether)` | `KirimGagal(rumah, 3e18)` | Isi kontrak 8, `tercatatTerkirim` tetap 5e18 | Satu baris `if (!ok)` membatalkan semuanya |
| 5 | Ani | `antar(Citra, 50 ether)` | `KirimGagal(Citra, 50e18)` | Tidak berubah | `ok` juga `false` saat isi kontrak tidak cukup |

Tebakan sebelum langkah 3: "Apakah panggilannya berhasil, dan berapa isi kontrak sesudahnya?" Setelah langkah 3, tunjukkan peringatan compiler `Return value of low-level calls not used.`

#### Kontrak C: `WhypeMini`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// WHYPE yang disederhanakan dan ditulis ulang untuk Solidity 0.8. Nama fungsi dan event mengikuti aslinya.
contract WhypeMini {
    mapping(address => uint256) public balanceOf;

    event Transfer(address indexed src, address indexed dst, uint256 wad);
    event Deposit(address indexed dst, uint256 wad);
    event Withdrawal(address indexed src, uint256 wad);

    receive() external payable {
        deposit();
    }

    function deposit() public payable {
        balanceOf[msg.sender] += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    function withdraw(uint256 wad) external {
        require(balanceOf[msg.sender] >= wad);
        balanceOf[msg.sender] -= wad;
        (bool ok, ) = msg.sender.call{value: wad}("");
        require(ok);
        emit Withdrawal(msg.sender, wad);
    }

    function transfer(address dst, uint256 wad) external returns (bool) {
        require(balanceOf[msg.sender] >= wad);
        balanceOf[msg.sender] -= wad;
        balanceOf[dst] += wad;
        emit Transfer(msg.sender, dst, wad);
        return true;
    }

    function totalSupply() external view returns (uint256) {
        return address(this).balance;
    }
}
```

| # | Akun | Panggilan | Hasil | Sesudahnya | Pelajaran |
|---|---|---|---|---|---|
| 1 | Ani | `deposit()` + 5 HYPE | event `Deposit(Ani, 5e18)` | `balanceOf[Ani]` 5e18, isi kontrak 5 | HYPE masuk, catatan token bertambah |
| 2 | Ani | `transfer(Budi, 2000000000000000000)` | `true`, event `Transfer(Ani, Budi, 2e18)` | Ani 3e18, Budi 2e18, isi kontrak **tetap 5** | Token berpindah hanya dengan mengubah dua angka |
| 3 | Budi | `withdraw(1000000000000000000)` | event `Withdrawal(Budi, 1e18)` | Budi 1e18 WHYPE dan 10.001 HYPE, isi kontrak 4 | Budi menebus HYPE yang tidak pernah ia setor |
| 4 | Budi | `withdraw(3000000000000000000)` | revert tanpa pesan | Tidak berubah | Kontrak lama tidak menjelaskan kegagalannya. Bandingkan dengan `SaldoKurang` |
| 5 | Ani | `totalSupply()` | 4000000000000000000 | Tidak berubah | Setiap WHYPE didukung 1 HYPE |

Perbedaan dengan WHYPE asli, wajib ditulis di dekatnya: tidak ada `approve`, `allowance`, dan `transferFrom` (modul 6). `withdraw` memakai `call`, sedangkan yang asli memakai `transfer` dengan 2.300 gas. Aslinya ditulis untuk Solidity di bawah 0.6.

Yang perlu ditekankan: WHYPE strukturnya sama dengan `HypeJar`, yaitu mapping saldo yang didukung HYPE. Tambahannya hanya satu, `transfer`, sehingga saldonya bisa berpindah tangan. Itulah token, dan itu jembatan ke modul 6.

#### Kontrak D: `HypeJar` v2

Solusi lab 3, dengan `args={['Celengan Lebaran']}`. Dipakai di bagian 5.

| # | Akun | Panggilan | Hasil | Sesudahnya |
|---|---|---|---|---|
| 1 | Ani | `setor()` + 5 HYPE | event `Disetor(Ani, 5e18)` | Isi kontrak 5 |
| 2 | Budi | Kirim 7 HYPE langsung | event `Disetor(Budi, 7e18)` | Isi kontrak 12, `totalSimpanan` 12e18 |
| 3 | Ani | `tarik(2000000000000000000)` | event `Ditarik(Ani, 2e18)` | Isi kontrak 10, Ani 9.997 |
| 4 | Ani | `kunci(604800)` | event `Dikunci(Ani, 1798761600)` | `bukaPada` 1798761600 |
| 5 | Ani | `tarik(1000000000000000000)` | `MasihTerkunci(1798761600)` | Tidak berubah |
| 6 | Ani | `kunci(86400)` | `MasihTerkunci(1798761600)` | Tidak berubah |
| 7 | - | Majukan waktu 604.799 detik | - | Waktu 1798761599 |
| 8 | Ani | `tarik(1000000000000000000)` | `MasihTerkunci(1798761600)` | Tidak berubah |
| 9 | - | Majukan waktu 1 detik | - | Waktu 1798761600 |
| 10 | Ani | `tarikSebagaiWhype(1000000000000000000)` | event `Ditarik(Ani, 1e18)` | Isi kontrak 9, HYPE Ani **tetap 9.997**, WHYPE Ani 1 |

Langkah 2 butuh permintaan 4. Langkah 7 dan 9 butuh permintaan 1 dan 5. Langkah 10 butuh permintaan 3.

### Visual: tarik berulang

Diusulkan karena Penjelajah hanya menampilkan keadaan sebelum dan sesudah satu panggilan. Reentrancy terjadi di dalamnya.

Letak: bagian 3, setelah `Pengantar` dan sebelum lab 2. Folder `visual/`. Tidak butuh perubahan mesin: langkahnya tabel tetap, dan tesnya membandingkan hasil akhir dengan `contoh/TarikBerulang.sol` yang dijalankan di `Simulator`.

Kode yang ditampilkan, dengan baris aktif ditandai:

<div class="berdampingan">

```solidity
// Versi A
function tarikSemua() external {
    uint256 jumlah = saldo[msg.sender];
    require(jumlah > 0, "saldo nol");
    (bool ok, ) = msg.sender.call{value: jumlah}("");
    require(ok, "kirim gagal");
    saldo[msg.sender] = 0;
}
```

```solidity
// Versi B
function tarikSemua() external {
    uint256 jumlah = saldo[msg.sender];
    require(jumlah > 0, "saldo nol");
    saldo[msg.sender] = 0;
    (bool ok, ) = msg.sender.call{value: jumlah}("");
    require(ok, "kirim gagal");
}
```

</div>

```solidity
// Kontrak milik Budi
receive() external payable {
    if (address(_celengan).balance >= msg.value) {
        try _celengan.tarikSemua() {} catch {}
    }
}
```

**State**

| Nama | Isi |
|---|---|
| `versi` | `A` atau `B`. Mengganti versi kembali ke langkah 0 |
| `langkah` | Indeks di tabel di bawah |
| `tumpukan` | Panggilan yang belum selesai, dari luar ke dalam |
| `isiCelengan`, `tanganBudi` | HYPE yang benar-benar dipegang, jumlahnya selalu 3 |
| `catatanAni`, `catatanBudi` | Isi mapping `saldo` |

Tampilan: tiga kelompok angka (celengan, kontrak Budi, catatan), panah HYPE di antaranya, dan tumpukan panggilan yang bertambah ke dalam. Baris "HYPE dibanding catatan" menulis isi celengan dan jumlah catatan. Tandai dengan teks saat isi celengan lebih kecil dari jumlah catatan.

Kontrol: Mundur, Maju, Ulang, dan pilihan Versi A atau B. Semua bisa dipakai dengan keyboard. Perubahan diumumkan lewat `aria-live`. Panah tidak bergerak kalau reduced motion aktif.

Labelnya sengaja "Versi A" dan "Versi B". Jangan menulis "aman" atau "rentan" sebelum langkah terakhir, karena pelajar menebak dulu lewat kuis 5.

**Versi A.** Awal: Ani sudah menyetor 2 HYPE, kontrak Budi 1 HYPE.

| Langkah | Kejadian | Kedalaman | Isi celengan | Tangan Budi | Catatan Budi | Catatan Ani |
|---|---|---|---|---|---|---|
| 0 | Keadaan awal | 0 | 3 | 0 | 1 | 2 |
| 1 | Kontrak Budi memanggil `tarikSemua()`. `jumlah` = 1, lolos | 1 | 3 | 0 | 1 | 2 |
| 2 | Celengan mengirim 1. `receive()` milik Budi berjalan | 2 | 2 | 1 | 1 | 2 |
| 3 | `receive()` memanggil `tarikSemua()` lagi. Catatan masih 1, lolos | 3 | 2 | 1 | 1 | 2 |
| 4 | Celengan mengirim 1 lagi | 4 | 1 | 2 | 1 | 2 |
| 5 | `tarikSemua()` ketiga. Catatan masih 1, lolos | 5 | 1 | 2 | 1 | 2 |
| 6 | Celengan mengirim 1 lagi | 6 | 0 | 3 | 1 | 2 |
| 7 | Isi celengan 0, kurang dari 1. `receive()` berhenti | 6 | 0 | 3 | 1 | 2 |
| 8 | Panggilan terdalam baru sekarang menulis catatan 0 | 5 | 0 | 3 | 0 | 2 |
| 9 | Dua panggilan luar juga menulis 0. Semua berhasil | 1 | 0 | 3 | 0 | 2 |

Hasil akhir: Budi menyetor 1 dan membawa 3. Catatan Ani masih 2, tetapi celengan kosong.

**Versi B.** Keadaan awal sama.

| Langkah | Kejadian | Kedalaman | Isi celengan | Tangan Budi | Catatan Budi | Catatan Ani |
|---|---|---|---|---|---|---|
| 0 | Keadaan awal | 0 | 3 | 0 | 1 | 2 |
| 1 | Kontrak Budi memanggil `tarikSemua()`. `jumlah` = 1, lolos | 1 | 3 | 0 | 1 | 2 |
| 2 | Catatan ditulis 0 | 1 | 3 | 0 | 0 | 2 |
| 3 | Celengan mengirim 1. `receive()` milik Budi berjalan | 2 | 2 | 1 | 0 | 2 |
| 4 | `receive()` memanggil `tarikSemua()` lagi. `jumlah` = 0, ditolak "saldo nol" | 3 | 2 | 1 | 0 | 2 |
| 5 | Penolakan ditangkap `catch`. `receive()` selesai | 2 | 2 | 1 | 0 | 2 |
| 6 | Panggilan pertama selesai dengan berhasil | 1 | 2 | 1 | 0 | 2 |

Hasil akhir: Budi mendapat 1 miliknya. Ani tetap punya 2.

**Tes logika yang diminta**

- Di setiap langkah, `isiCelengan + tanganBudi` = 3.
- Versi A berakhir di 0, 3, 0, 2. Versi B berakhir di 2, 1, 0, 2.
- Hasil akhir kedua versi sama dengan `contoh/TarikBerulang.sol` di `Simulator`: Ani menyetor 2 HYPE ke celengan, lalu Budi memanggil `Penarik.mulai()` dengan 1 HYPE.
- Isi celengan lebih kecil dari jumlah catatan mulai langkah 2 di versi A (2 dibanding 3), dan tidak pernah di versi B. Itulah inti visualnya: di versi A, catatan tertinggal dari kenyataan selama kode orang lain berjalan.

### Penyederhanaan yang ditulis di dekat komponen

- Gas tidak dipotong dari saldo. Di jaringan asli, saldo Ani berkurang sedikit lebih banyak dari yang ia kirim.
- Waktu di simulator hanya bergerak saat kamu memajukannya. Di HyperEVM waktunya mengikuti blok.
- Visual menampilkan panggilan yang penting saja. EVM menjalankan banyak instruksi di antaranya (modul 7).
- Budi di visual adalah kontrak. Wallet biasa tidak menjalankan kode saat menerima HYPE.
- `WhypeMini` bukan WHYPE asli. Perbedaannya ada di bagian kontrak C.

## Kuis

**1. Isi kontrak 2 HYPE. Budi memanggil fungsi `payable` dengan 3 HYPE. Berapa `address(this).balance` di baris pertama fungsi itu?** (tebakan sebelum `KotakTip` langkah 2)

- A. 2 HYPE. *Salah: HYPE dipindahkan sebelum kode fungsi berjalan, bukan sesudahnya.*
- B. 3 HYPE. *Salah: itu `msg.value`, jumlah yang dikirim panggilan ini saja.*
- C. 5 HYPE. **Benar: kiriman sudah termasuk. Karena itu saldo kontrak tidak bisa dipakai untuk menghitung satu setoran.**
- D. 0 HYPE. *Salah: saldo kontrak tidak direset di setiap panggilan.*

**2. Kontrak hanya punya `setor() external payable`, tanpa `receive()`. Seseorang menekan Send 1 HYPE ke alamat kontrak dari wallet. Apa yang terjadi?**

- A. Pengirimannya gagal dan HYPE tetap di wallet. **Benar: data panggilannya kosong, dan tidak ada fungsi yang menerimanya. Yang terpakai hanya gas.**
- B. `setor()` dijalankan otomatis. *Salah: Solidity tidak menebak. Fungsi dipilih dari data panggilan, dan di sini datanya kosong.*
- C. HYPE masuk tetapi tidak tercatat. *Salah: itu yang terjadi kalau ada `receive()` kosong.*
- D. HYPE hangus. *Salah: revert mengembalikan nilai yang dikirim.*

**3. Kamu ingin kontrakmu memberi bonus kepada orang yang pernah menyetor. Bisakah kontrak mencarinya dari event `Disetor`?**

- A. Bisa, karena `penabung` ditandai `indexed`. *Salah: `indexed` membantu pencarian dari luar chain.*
- B. Bisa, tetapi hanya event miliknya sendiri. *Salah: kontrak tidak bisa membaca event mana pun, termasuk miliknya.*
- C. Bisa, selama masih di blok yang sama. *Salah: tidak ada batas waktu yang membuatnya bisa dibaca.*
- D. Tidak bisa. **Benar: log hanya untuk dibaca dari luar. Data yang dibutuhkan kontrak harus disimpan di storage.**

**4. Sebuah fungsi mengurangi saldo Citra, lalu menjalankan `citra.call{value: jumlah}("");` tanpa memeriksa hasilnya. Citra adalah kontrak tanpa `receive()`. Apa akibatnya?**

- A. Transaksi revert, jadi semuanya aman. *Salah: `call` tidak meneruskan kegagalan. Ia mengembalikan `false`.*
- B. Saldo Citra berkurang, HYPE-nya tetap di kontrak, dan transaksi tercatat berhasil. **Benar: ini `requests.post` tanpa `raise_for_status()`, dengan uang sungguhan.**
- C. HYPE terkirim dan tersangkut di alamat Citra. *Salah: pengiriman yang gagal tidak memindahkan apa pun.*
- D. Compiler menolak kodenya. *Salah: hanya ada peringatan `Return value of low-level calls not used.`*

**5. Lihat versi A dan B di bawah. Ani punya 2 HYPE di celengan, kontrak Budi 1 HYPE. Kontrak Budi menarik lagi setiap kali menerima HYPE. Berapa yang ia bawa dari versi A?** (tebakan sebelum visual)

- A. 1 HYPE. *Salah: itu hasil versi B. Di versi A, saldonya belum dikurangi saat ia menarik lagi.*
- B. 2 HYPE. *Salah: tidak ada yang menghentikannya di penarikan kedua. Catatannya masih 1.*
- C. 3 HYPE. **Benar: setiap penarikan membaca catatan yang belum diubah, sampai celengan kosong.**
- D. 0, karena panggilan berulang ditolak EVM. *Salah: EVM mengizinkan kontrak dipanggil lagi sebelum panggilan pertamanya selesai.*

**6. Celengan terkunci sampai Jumat pukul 00.00. Apa yang terjadi di kontrak tepat pada waktu itu?** (tebakan sebelum materi `block.timestamp`)

- A. EVM menjalankan fungsi pembuka otomatis. *Salah: tidak ada cron di EVM. Kode hanya berjalan kalau dipanggil.*
- B. Validator menghapus kuncinya dari storage. *Salah: tidak ada yang mengubah storage tanpa transaksi.*
- C. Event `Dibuka` diterbitkan. *Salah: event juga membutuhkan kode yang berjalan.*
- D. Tidak ada. **Benar: storage tidak berubah. Panggilan berikutnya hanya membandingkan waktu blok dengan `bukaPada`, dan sekarang lolos.**

**7. Ani memegang 3 WHYPE dan mengirim 1 ke Budi dengan `transfer`. Apa yang berubah?**

- A. Saldo HYPE Budi bertambah 1. *Salah: Budi menerima token. HYPE baru ia dapat setelah memanggil `withdraw`.*
- B. Dua angka di mapping `balanceOf` milik kontrak WHYPE. **Benar: HYPE di dalam kontrak tidak bergerak. Kepemilikannya yang berpindah.**
- C. `receive()` milik Budi dijalankan. *Salah: tidak ada HYPE yang dikirim ke Budi, jadi kodenya tidak dipanggil.*
- D. Token berpindah ke dalam wallet Budi. *Salah: token tidak disimpan di wallet. Wallet hanya membaca angka dari kontrak token.*

## Pertanyaan wawancara

**1. Jelaskan reentrancy dengan contoh, dan sebutkan bagaimana kamu mencegahnya.**

Jawaban kuat menyebut: mengirim HYPE ke kontrak menjalankan kodenya, dan kode itu bisa memanggil balik sebelum fungsi pertama selesai. Kalau catatan belum diubah, pemeriksaan yang sama lolos lagi. Pencegahannya: periksa, catat, baru kirim. Nilai tambah: bukan hanya soal HYPE, karena setiap panggilan ke kontrak lain bisa membuka celah yang sama, dan reentrancy guard adalah lapisan tambahan.

**2. Kenapa `transfer` tidak lagi disarankan untuk mengirim HYPE atau ETH, dan apa risiko penggantinya?**

Jawaban kuat menyebut: `transfer` hanya memberi 2.300 gas, sehingga penerima yang menulis storage gagal, termasuk smart wallet. Compiler sudah menandainya deprecated. Penggantinya `call`, yang tidak revert sendiri, jadi hasilnya wajib diperiksa. `call` juga meneruskan hampir semua gas, jadi urutan catat lalu kirim menjadi wajib. Nilai tambah: WHYPE di HyperEVM masih memakai `transfer` di `withdraw`, sehingga kontrak yang membuka WHYPE harus punya `receive()` yang sangat murah.

**3. Apakah `address(this).balance` selalu sama dengan jumlah semua saldo penabung di `HypeJar` v2? Kapan perbedaannya berbahaya?**

Jawaban kuat menyebut: tidak selalu. HYPE bisa masuk tanpa menjalankan `receive()`, misalnya lewat `selfdestruct`, sehingga isi kontrak bisa lebih besar dari `totalSimpanan`. Yang harus selalu benar: isi kontrak tidak kurang dari `totalSimpanan`. Lebih besar tidak merugikan penabung, asalkan kontrak tidak memakai saldo itu untuk menghitung setoran atau syarat kesetaraan (`==`). Kurang berarti ada penabung yang tidak bisa dibayar. Nilai tambah: ini calon invariant test di modul 8.

## Permintaan ke lead

**Keputusan lead, 2026-12-25: kedelapan permintaan diterima dan sudah dipasang di mesin dan Penjelajah.** Isian angka menerima `2 ether` dan `7 days`, jadi pelajaran tidak perlu menyuruh mengetik 18 nol. Kontrol "Majukan waktu" muncul kalau kode kontrak memakai `block.timestamp`. `kunci` dan `tarikSebagaiWhype` disetujui.

Semuanya sudah dicoba di salinan mesin. Patch untuk `evm.ts` ada di `usulan-evm.diff` di folder draf, dan kedelapan tes di `tes/mesin.test.ts` tetap lulus dengan patch itu.

**Wajib, menghalangi lab:**

| # | Permintaan | Alasan | Cara yang sudah dicoba |
|---|---|---|---|
| 1 | Waktu blok mulai dari 1798156800 (2026-12-25 00:00:00 UTC), dan `vm.warp(uint256)` di alamat cheatcode Foundry | Sekarang `block.timestamp` selalu 0. Tes kunci tidak bisa dibuat, dan `salah-simpan-lamanya` lolos lebih banyak tes karena `0 + lama` sama dengan `lama` | Precompile di `0x7109709ECfa91a80626fF3989D68f67F5b1DD12D` yang mengubah header blok. Alamat itu perlu kode satu byte, karena Solidity memeriksa keberadaan kode |
| 2 | `vm.recordLogs()` dan `vm.getRecordedLogs()` | Kontrak tidak bisa membaca event. Tanpa ini, lima jawaban salah tentang event tidak tertangkap | Mengumpulkan log dari `afterMessage` untuk panggilan langsung kontrak tes. Panggilan yang revert tidak ikut |
| 3 | WHYPE asli terpasang di `0x5555...5555` | Lab 3 dan `HypeJar` v2 memakai alamat konstan, sama seperti kode sungguhan | Bytecode dari `eth_getCode` mainnet ditambah slot 0 sampai 2 (`name`, `symbol`, `decimals`). File: `mesin-usulan/whype.ts` |

**Wajib untuk Penjelajah:**

| # | Permintaan | Alasan |
|---|---|---|
| 4 | Tombol "Kirim HYPE langsung" kalau ABI punya `receive` | `receive()` tidak muncul sebagai fungsi di ABI, jadi sekarang tidak bisa dicoba. `Simulator.kirim` sudah ada di patch |
| 5 | Tombol "Majukan waktu" dengan isian detik, dan waktu blok yang terlihat | Tanpa ini, kunci di kontrak D tidak pernah terbuka. `majukanWaktu` dan `waktu` sudah ada di patch |

**Berguna, tidak menghalangi:**

| # | Permintaan | Alasan |
|---|---|---|
| 6 | Angka wei besar di storage diberi keterangan, misalnya `2000000000000000000 (2 ether)` | Tabel saldo sudah dalam HYPE, tabel storage masih wei. Modul ini membandingkan keduanya terus-menerus |
| 7 | Isian angka menerima `2 ether` dan `7 days` | Mengetik 18 nol rawan salah, dan penulisannya sama dengan Solidity |
| 8 | Saldo WHYPE per akun di tabel saldo, kalau tidak nol | Langkah 10 kontrak D memindahkan WHYPE, dan sekarang hasilnya tidak terlihat |

Yang tidak diminta: penampil aliran panggilan di mesin. Visual reentrancy cukup memakai tabel langkah di atas.

Kalau permintaan 2 ditolak, `testEventDisetorDariKeduaPintu`, `testEventDitarik`, dan lima jawaban salah tentang event dihapus. Event lalu hanya diperiksa lewat Penjelajah dan kuis.
