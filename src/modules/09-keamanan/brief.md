# Brief: Keamanan

Semua kontrak, eksploit, tambalan, dan jawaban salah di bawah sudah dijalankan pada 2026-12-26. Lab browser diuji di salinan `src/mesin/`. Proyek laptop diuji dengan forge 1.11.0, solc 0.8.39, dan OpenZeppelin 5.6.1 di folder sementara. Yang belum dijalankan ada di [bagian terakhir](#belum-dijalankan).

Draf sudah disalin ke folder modul ini pada 2026-12-26. Brief ditinjau dan diterima lead pada 2026-12-26.

| Isi | Kegunaan |
|---|---|
| `lab/` | Dua lab browser |
| `proyek/` | Disalin pelajar ke `C:\web3\clubvault` |
| `contoh/` | Kontrak untuk Penjelajah dan visual |
| `jawaban/` | Eksploit dan 16 tambalan. Tidak ikut disalin pelajar |

## Tujuan

Setelah modul ini, pelajar bisa:

1. Membaca kontrak yang belum pernah dilihat dengan empat pertanyaan yang tetap, bukan dengan menghafal nama serangan.
2. Menulis kontrak penyerang untuk reentrancy, dan menjelaskan kenapa kunci di satu fungsi belum tentu cukup.
3. Memasang hak akses dan jeda dengan OpenZeppelin, dan menyebut siapa yang bisa melakukan apa.
4. Menghitung kerugian dari harga yang digeser, pembulatan, dan setoran pertama, dengan angka pasti.
5. Menulis eksploit sebagai tes, laporan temuan yang bisa ditindaklanjuti, dan tambalan yang tidak merusak perilaku normal.

Hasil nyatanya: repo `clubvault` berisi lima eksploit, laporan `AUDIT.md`, dan kontrak yang sudah ditambal.

**Empat pertanyaan** yang menjadi benang modul:

1. **Siapa** boleh memanggil ini, dan atas nama siapa?
2. **Kapan**? Sebelum siap, saat dijeda, dua kali, atau di antara dua transaksi orang lain?
3. **Kode siapa** yang berjalan di tengah, dan apa yang belum dicatat saat itu?
4. **Angka ini dari mana**? Siapa yang bisa menggesernya, dan siapa yang mendapat sisa pembagiannya?

Di luar cakupan:

| Topik | Modul |
|---|---|
| AMM, lending, slippage, likuidasi, flash loan sebagai produk | 10. Di sini harga toko cukup berupa perbandingan stok |
| Isi precompile dan CoreWriter | 12 dan 13. Di sini dua risiko saja |
| Membuat proxy dan tabrakan storage | 7, sudah. Di sini hanya pengambilalihan initializer |
| Visual serangan inflasi | 6, sudah. Di sini dirujuk, tidak diulang |
| Alat analisis otomatis dan verifikasi formal | Satu kalimat |

## Keputusan rancangan

| Pertanyaan | Keputusan | Alasan |
|---|---|---|
| Browser atau laptop | Dua lab di browser, satu audit di laptop | Serangan pertama harus bisa dicoba tanpa hambatan alat. Audit butuh `prank`, banyak file, dan kontrak lebih panjang, dan itu cara kerja sebenarnya |
| Lab 1 | Pelajar menulis penyerang | Modul 5 hanya memperlihatkan reentrancy. Menulisnya sendiri memaksa pelajar memikirkan kapan kode orang lain berjalan |
| Lab 2 | Pelajar memperkuat kontrak dari lima aturan | Memasukkan hak akses, jeda, token berbiaya, dan kunci tanpa empat lab terpisah. Aturannya diberikan, letak kesalahannya tidak |
| Kontrak audit | Satu kontrak 134 baris, lima celah, tanpa penanda | Celah saling menutupi seperti di kode asli. Kontrak ini punya tes tim yang semuanya hijau, jadi "tesnya lulus" terbukti bukan jaminan |
| Jumlah celah disebut? | Ya, oleh `check.ps1` ("dari 5"), beserta satu peringatan bahwa audit sungguhan tidak memberi jumlahnya | Tanpa itu pemula tidak tahu kapan berhenti |
| Cara membuktikan eksploit | Tes dijalankan di kontrak asli, di versi aman, dan di lima versi yang masing-masing hanya punya satu celah | Membedakan "serangan berhasil" dari "tesnya memang selalu lulus", dan tahu celah mana yang terbukti tanpa membocorkannya lebih dulu |
| Bahasa kode | Inggris, seperti modul 8 | Penjelasan, laporan, dan akun tetap Indonesia |
| Kunci yang diajarkan | `ReentrancyGuardTransient` | `ReentrancyGuard` biasa ditandai usang di 5.6.1. HyperEVM memakai Cancun, jadi transient storage tersedia |

**Etika**, di pembuka (tiga kalimat): menyerang kontrak milik orang lain tanpa izin adalah pencurian, walaupun kodenya terbuka. Semua latihan di sini berjalan di browser atau di laptopmu. Untuk kontrak orang lain, jalurnya adalah program bug bounty, dan aturannya dibaca lebih dulu.

## Fakta

### Alat dan aturan bahasa

| Fakta | Sumber | Dicek |
|---|---|---|
| Panggilan ke kontrak lain menyerahkan kendali ke kontrak itu. Docs menekankan bahwa reentrancy bukan hanya akibat pengiriman Ether, dan keadaan beberapa kontrak harus ikut diperhitungkan | https://docs.soliditylang.org/en/v0.8.39/security-considerations.html | 2026-12-26 |
| Docs menyarankan checks-effects-interactions, dan melarang `tx.origin` untuk memeriksa hak | https://docs.soliditylang.org/en/v0.8.39/security-considerations.html | 2026-12-26 |
| Transient storage dibuang di akhir transaksi. `TSTORE` dan `TLOAD` masing-masing 100 gas. Kunci reentrancy adalah contoh pemakaian pertama di EIP-nya | https://eips.ethereum.org/EIPS/eip-1153 | 2026-12-26 |
| `ReentrancyGuard` ditandai usang di OpenZeppelin 5.6.1. Penggantinya `ReentrancyGuardTransient`, untuk chain yang mendukung EIP-1153 | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/utils/ReentrancyGuard.sol | 2026-12-26 |
| `ReentrancyGuardTransient` juga menyediakan `nonReentrantView`, untuk fungsi baca yang harus menolak selama kunci terpasang | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/utils/ReentrancyGuardTransient.sol | 2026-12-26 |
| Biaya kunci di lab, panggilan kedua ke fungsi yang menambah satu angka: tanpa kunci 5.353 gas, kunci storage 10.871, kunci transient 6.173. Optimizer mati, pengembalian gas tidak dihitung | Diuji di mesin lab | 2026-12-26 |
| `Ownable2Step` baru memindahkan kepemilikan sesudah pemilik baru memanggil `acceptOwnership` | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/access/Ownable2Step.sol | 2026-12-26 |
| `AccessControl` memakai peran. Secara bawaan, `DEFAULT_ADMIN_ROLE` mengatur semua peran, termasuk dirinya sendiri | https://docs.openzeppelin.com/contracts/5.x/access-control | 2026-12-26 |
| `Pausable` hanya menyediakan `_pause`, `_unpause`, dan modifier. Tanpa fungsi publik buatanmu, kontrak tidak bisa dijeda | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/utils/Pausable.sol | 2026-12-26 |
| Mengganti izin dengan `approve` membuka celah urutan transaksi. EIP-nya menyarankan aplikasi menyetel 0 lebih dulu, dan kontrak token tidak memaksanya | https://eips.ethereum.org/EIPS/eip-20 | 2026-12-26 |
| Vault ERC-4626 yang kosong atau hampir kosong berisiko tinggi dicuri lewat kiriman langsung. OpenZeppelin memakai share dan aset virtual | https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.6.1/contracts/token/ERC20/extensions/ERC4626.sol | 2026-12-26 |

### Insiden dan standar laporan

| Fakta | Sumber | Dicek |
|---|---|---|
| Parity, 6 November 2017: seseorang menjadi pemilik kontrak pustaka yang belum disiapkan, lalu menghancurkannya | https://github.com/openethereum/parity-ethereum/issues/6995 | 2026-12-26 |
| Pustaka itu dipakai dompet multisig banyak pihak, dan Ether mereka tidak bisa diakses lagi. Usulan memulihkannya, EIP-999, berstatus Withdrawn | https://eips.ethereum.org/EIPS/eip-999 | 2026-12-26 |
| Vyper 0.2.15, 0.2.16, dan 0.3.0 memberi setiap fungsi `@nonreentrant` slot kunci sendiri, jadi fungsi lain tetap terbuka. Beberapa pool Curve diserang pada 30 Juli 2023. Diperbaiki di 0.3.1 | https://hackmd.io/@vyperlang/HJUgNMhs2 | 2026-12-26 |
| Mango Markets, 11 Oktober 2022: menurut gugatan CFTC, harga di oracle naik lebih dari 13 kali lipat dalam sekitar 30 menit, dan lebih dari 110 juta dolar ditarik | https://www.cftc.gov/PressRoom/PressReleases/8647-23 | 2026-12-26 |
| Balancer v2, 3 November 2025: pembulatan yang selalu ke bawah, apa pun arah penukarannya, diperbesar dengan banyak penukaran dalam satu panggilan saat saldo sangat kecil. OpenZeppelin menulis kerugian lebih dari 120 juta dolar, termasuk protokol turunannya | https://www.openzeppelin.com/news/understanding-the-balancer-v2-exploit | 2026-12-26 |
| Untuk kejadian yang sama, Trail of Bits menulis lebih dari 100 juta dolar di sembilan jaringan | https://blog.trailofbits.com/2025/11/07/balancer-hack-analysis-and-guidance-for-the-defi-ecosystem/ | 2026-12-26 |
| OWASP Smart Contract Top 10 edisi 2026: hak akses nomor 1, logika bisnis 2, manipulasi oracle 3, kesalahan hitung 7, reentrancy 8 | https://scs.owasp.org/sctop10/ | 2026-12-26 |
| Tingkat di Code4rena: tinggi kalau aset bisa dicuri atau hilang langsung, sedang kalau aset tidak langsung terancam tetapi fungsi atau ketersediaannya terganggu | https://docs.code4rena.com/competitions/severity-categorization | 2026-12-26 |

### Khusus HyperEVM

| Fakta | Sumber | Dicek |
|---|---|---|
| Nilai yang dibaca precompile sama dengan keadaan HyperCore saat blok EVM disusun. Masukan yang salah menghabiskan semua gas yang diberikan | https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/interacting-with-hypercore | 2026-12-26 |
| Aksi CoreWriter ditunda sampai beberapa detik. Docs meminta kontrak menganggap setiap aksi bisa gagal, dan menanganinya di catatannya sendiri | https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/interacting-with-hypercore | 2026-12-26 |
| Aksi CoreWriter diproses sesudah blok EVM selesai disusun. Jadi transaksi EVM yang memintanya sudah berhasil sebelum hasil aksinya diketahui | Turunan dari urutan di https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/hyperevm/interaction-timings | 2026-12-26 |

Tidak dipakai, karena sumber utamanya tidak ditemukan atau tidak terbaca: jumlah dompet dan Ether di kasus Parity (hanya sumber kedua), post-mortem resmi Balancer (403), dan insiden Hyperdrive di HyperEVM (hanya berita).

Untuk Mango, tulis "menurut gugatan CFTC" dan jangan menyebut nama orang. Menurut berita, putusan pidananya dibatalkan pada Mei 2025.

## Urutan pelajaran

Sekitar 4.500 kata. Setiap bagian dimulai dengan satu pertanyaan dari empat tadi, dan ditutup dengan kontrak pendek yang diperiksa memakai pertanyaan itu.

| Bagian | Isi | Interaksi |
|---|---|---|
| Pembuka | Dompet yang bisa diambil alih. Etika. Empat pertanyaan | Penjelajah `SavingsWallet` |
| 1. Siapa, dan kapan | `Ownable`, `Ownable2Step`, `AccessControl`, `Pausable`. `tx.origin`. Initializer. Parity | Kuis 1 dan 2 |
| 2. Kode orang lain di tengah | Tulis penyerang. Kunci. Fungsi lain sebagai pintu masuk. Kunci transient. Kontrak lain yang membaca angka lama. Vyper | Lab 1, visual `TumpukanPanggilan`, kuis 3 dan 4 |
| 3. Angka dari mana | Kiriman langsung, token berbiaya, harga dari stok, harga basi. Mango. Dua risiko HyperEVM | Visual `GeserHarga`, lab 2, kuis 5 dan 6 |
| 4. Siapa mendapat sisanya | Arah pembulatan, bagi sebelum kali, inflasi (rujuk modul 6). Balancer | Penjelajah `Rounding`, kuis 7 |
| 5. Di antara dua transaksi | `approve` yang diganti, front-running (orang lain menyelipkan transaksi lebih dulu) | Penjelajah `PracticeToken` |
| 6. Laporan yang berguna | Judul, tingkat, dampak, langkah, saran. Contoh `HypeBank` | Kuis 8 |
| 7. Audit di laptop | ClubVault: baca, buktikan, laporkan, tambal | Proyek |
| Penutup | Tantangan, wawancara | |

### Istilah dan sintaks yang harus dijelaskan saat pertama muncul

| Istilah | Penjelasan |
|---|---|
| exploit | Tes atau kontrak yang membuktikan celah dengan kerugian nyata |
| reentrancy guard, "kunci" | Satu penanda "sedang berjalan". Fungsi yang memakainya menolak dipanggil selama penanda itu menyala |
| cross-function reentrancy | Masuk lagi lewat fungsi **lain** yang memakai catatan yang sama |
| read-only reentrancy | Tidak ada yang ditulis saat masuk lagi. Kontrak lain membaca angka yang belum diperbarui, lalu mempercayainya |
| transient storage | Catatan milik kontrak yang hilang di akhir transaksi |
| spot price, "harga stok" | Harga yang dihitung dari isi toko saat ini, jadi bergeser oleh satu pembelian |
| oracle, "harga terpasang" | Harga yang dipasang pihak tertentu, beserta waktunya |
| front-running | Transaksi orang lain berjalan sebelum milikmu karena isinya sudah terlihat atau urutannya bisa dibayar |
| `onlyOwner`, `whenNotPaused`, `nonReentrant` | Modifier. Ditulis di baris fungsi dan berjalan dari kiri ke kanan |
| `Ownable(msg.sender)` | Argumen untuk constructor induk, ditulis di baris constructor |
| `vm.startPrank` dan `vm.stopPrank` | Seperti `prank`, tetapi berlaku sampai dihentikan. Belum muncul di modul 8 |
| `assertGt`, `assertLt` | Lebih besar dari, lebih kecil dari. Belum muncul di modul 8 |

Pakai "kunci" hanya untuk reentrancy guard, dan "jeda" hanya untuk `Pausable`. Di modul 5 "kunci" berarti kunci waktu. Sebutkan bedanya sekali.

### Perbandingan dengan Python

| Python | Di sini | Batasnya |
|---|---|---|
| `await` di tengah fungsi | Panggilan ke kontrak lain | Di Python kamu memilih apa yang ditunggu. Di sini penerima memilih kodenya |
| `asyncio.Lock` | `nonReentrant` | Lock menunggu giliran. Guard menolak dan membatalkan |
| Dependency di FastAPI yang memeriksa pengguna | Modifier seperti `onlyOwner` | Endpoint tanpa dependency masih bisa terlindung jaringan. Fungsi `external` selalu terbuka untuk semua orang |
| `a // b` membulatkan ke bawah | Pembagian Solidity memotong | Untuk bilangan positif hasilnya sama. Tidak ada `float` untuk menghindarinya |
| Menambal server lalu deploy ulang | Kontrak tanpa proxy tidak bisa ditambal | Karena itu urutannya: temukan sebelum deploy |

### Contoh di Penjelajah (hasil di mesin lab)

| Kontrak | Panggilan | Hasil |
|---|---|---|
| `SavingsWallet` | Ani `initialize(Ani)`, Ani mengirim HYPE, Budi `withdrawAll()` | Ditolak, `NotOwner(Budi)` |
| | Budi `initialize(Budi)`, lalu Ani `withdrawAll()` | Ani ditolak. Pemiliknya sekarang Budi |
| | Budi `withdrawAll()` | Berhasil |
| `PracticeToken` | Ani `faucet()`, `approve(Budi, 50)`. Budi menarik 50. Ani `approve(Budi, 30)`. Budi menarik 30 | Budi memegang 80, Ani 20. Ani mengira batasnya 30 |
| `Rounding`, biaya 0,3% | `divideFirst`, `multiplyFirst`, `multiplyFirstRoundUp` untuk 999 | 0, 2, 3 |
| | Untuk 1.999 | 3, 5, 6 |
| | Untuk 10.000 | 30, 30, 30. Angka bulat menyembunyikan bug |

Untuk `PracticeToken`, minta pelajar menebak total Budi sebelum langkah terakhir. Mengganti 50 menjadi 30 lewat 0 tidak menghapus bahayanya kalau Budi sudah menarik 50. Yang berubah: Ani sempat melihatnya sebelum memberi 30.

### Kuis

Pilihan benar tidak selalu yang terpanjang.

**1. Kontrak hadiah memeriksa `tx.origin == owner`. Owner membuka situs asing dan menandatangani transaksi ke kontrak di sana. Apa yang bisa terjadi?**
- Tidak ada, karena `owner` tidak memanggil kontrak hadiah. *Kontrak asing itu yang memanggilnya, dan `tx.origin` tetap owner.*
- Kontrak asing bisa mengambil hadiahnya. (benar) *`tx.origin` adalah pengirim transaksi, bukan pemanggil langsung.*
- Transaksinya gagal karena ada dua kontrak. *Panggilan berantai itu biasa.*

**2. Kontrak logika di belakang proxy punya `initialize()` yang hanya berhasil sekali. Tim memanggilnya lewat proxy. Apa yang masih terbuka?**
- Tidak ada, karena sudah terpakai. *Yang terpakai ada di storage proxy.*
- `initialize()` di kontrak logikanya sendiri. (benar) *Storage-nya masih kosong. Kunci dari constructor kontrak logika.*
- `initialize()` lewat proxy, setelah satu hari. *Tidak ada batas waktu di sana.*

**3. `claim()` mengirim token biasa OpenZeppelin, lalu mencatat bahwa hadiah sudah diambil. Bisa diserang lewat reentrancy?**
- Dengan token ini tidak, tetapi urutannya tetap harus dibalik. (benar) *Token biasa tidak memanggil penerima. Token lain bisa, dan kontrakmu mungkin nanti memakainya.*
- Bisa, karena setiap transfer token menjalankan `receive()`. *`receive()` hanya untuk HYPE.*
- Tidak, karena reentrancy hanya terjadi pada HYPE. *Token yang memberi tahu penerima juga membukanya. Lab 2 memakai token seperti itu.*

**4. Semua fungsi yang menulis di sebuah pool memakai `nonReentrant`. Kontrak pinjaman membaca `pool.sharePrice()`. Apa yang masih harus diperiksa?**
- Tidak ada, karena pool sudah terkunci. *Fungsi baca tidak ikut terkunci.*
- Apakah harga itu bisa dibaca saat pool belum selesai mencatat. (benar) *Pool bisa mencatat lebih dulu, atau memakai `nonReentrantView`.*
- Apakah kontrak pinjaman punya `receive()`. *Tidak berhubungan dengan angka yang dibacanya.*

**5. Celengan memakai `token.balanceOf(address(this))` sebagai total setoran. Siapa yang bisa mengubah angka itu?**
- Hanya penabung, lewat `deposit`. *Transfer langsung juga mengubahnya.*
- Siapa pun yang memegang tokennya. (benar)
- Hanya owner celengan. *Owner tidak punya hak khusus atas token yang dikirim orang.*

**6. Kontrakmu mengirim aksi CoreWriter dan transaksinya berhasil. Bolehkah langsung mencatat bahwa ordernya terpasang?**
- Boleh, karena transaksinya tidak revert. *Aksinya berjalan belakangan, dan kegagalannya tidak membatalkan transaksi ini.*
- Belum. Catat sebagai permintaan, lalu periksa hasilnya. (benar)
- Boleh kalau gasnya cukup. *Gas tidak menentukan hasil di HyperCore.*

**7. Vault menghitung share yang harus dibakar untuk menarik 10 token. Hasil pembagiannya 6,4. Berapa yang dibakar?**
- 6, karena Solidity memotong. *Penarik mendapat 0,4 share gratis, dibayar anggota lain.*
- 7. (benar) *Sisa pembagian ditanggung penarik, bukan anggota yang tinggal.*
- 6 atau 7, selisihnya terlalu kecil untuk dibahas. *Balancer kehilangan dana karena selisih kecil yang diulang.*

**8. Mana judul temuan yang paling berguna?**
- "Reentrancy di `claimReward`". *Belum menyebut siapa yang rugi.*
- "Penyerang bisa mengambil hadiah berkali-kali karena klaimnya dicatat sesudah pengiriman". (benar)
- "Kontrak ini sangat berbahaya dan harus segera diperbaiki seluruhnya". *Tidak bisa ditindaklanjuti.*

## Lab

### Lab 1: tulis penyerangnya (`lab/1-serangan-pertama`)

`HypeBank` mengirim HYPE sebelum mencatat. Pelajar melengkapi `Attacker`: setor lalu tarik (TODO 1), tarik lagi di `receive()` (TODO 2), kirim hasil ke owner (TODO 3). Tes 1 memakai bank palsu yang hanya mencatat panggilan, jadi TODO 1 bisa hijau sendiri.

| Tes | Isi |
|---|---|
| `test_1_ModalDisetorLaluDitarik` | 3 HYPE sampai di `deposit`, `withdrawAll` dipanggil |
| `test_2_BankKosong` | Bank 10, modal 1, semua keluar |
| `test_3_IsiBankSamaDenganTarikan` | Bank 2, modal 2. Batas tepat |
| `test_4_BerhentiSaatTidakCukup` | Bank 5, modal 2. Tersisa 1 |
| `test_5_HasilSampaiKeOwner` | Owner menerima modal dan isi bank |

| File | Lulus | Yang tertangkap |
|---|---|---|
| `awal.sol` | 0 dari 5 | |
| `solusi.sol` | 5 dari 5 | |
| `benar-baca-catatan.sol`, `benar-try-catch.sol` | 5 dari 5 | Syarat berhenti dari catatan bank, atau `try/catch` |
| `salah-tanpa-ulang.sol` | 1 dari 5 | `receive()` kosong |
| `salah-tanpa-syarat-berhenti.sol` | 1 dari 5 | Tarikan terakhir gagal dan membatalkan semuanya |
| `salah-lebih-besar-saja.sol` | 2 dari 5 | `>` alih-alih `>=` |
| `salah-sampai-nol.sol` | 4 dari 5 | Berhenti hanya kalau bank kosong |
| `salah-hasil-tertinggal.sol` | 4 dari 5 | HYPE tidak dikirim ke owner |
| `salah-lupa-modal.sol` | 0 dari 5 | Setoran 0 |
| `salah-simpan-modal-dulu.sol` | 3 dari 5 | Hanya separuh modal disetor |
| `salah-bank-ditambal.sol` | 1 dari 5 | Pelajar menukar baris di bank, bukan menulis penyerang |

Sesudah lulus, pelajar menukar dua baris di `HypeBank` dan melihat serangannya sendiri gagal. Hasilnya sama dengan `salah-bank-ditambal.sol`: "attack() dibatalkan: HYPE transfer failed". Tebak dulu: tes mana yang masih hijau?

### Lab 2: perkuat celengan (`lab/2-perkuat-celengan`)

`TokenJar` bekerja untuk token biasa dan orang jujur. Lima aturannya tertulis di kode, dan nomor tes sama dengan nomor aturan.

| Aturan | Isi |
|---|---|
| 1 | Owner mengganti guardian dan membuka jeda. Guardian dan owner boleh menjeda |
| 2 | Jeda menutup setoran, tidak pernah menutup penarikan |
| 3 | Yang dicatat adalah token yang benar-benar tiba |
| 4 | Catatan tetap benar walaupun token memanggil kode lain di tengah transfer |
| 5 | Owner boleh mengambil token yang salah kirim, tidak pernah milik penabung |

Awalnya dua tes hijau: setor dan tarik biasa (`test_0`), dan setor di dalam setor (`test_4b`). **`test_4b` bisa menjadi merah sesudah aturan 3 selesai**, karena selisih saldo menghitung setoran yang diselipkan. Ini disengaja dan disebut di pelajaran: satu perbaikan bisa membuka celah lain.

| File | Lulus | Yang tertangkap |
|---|---|---|
| `awal.sol` | 2 dari 8 | |
| `solusi.sol` | 8 dari 8 | |
| `benar-modifier-sendiri.sol`, `benar-kunci-di-setoran-saja.sol`, `benar-baca-ulang-di-tarik.sol` | 8 dari 8 | Modifier buatan sendiri, `withdraw` yang mencatat dulu tanpa kunci, `withdraw` yang terkunci tanpa ditukar urutannya |
| `salah-lupa-setguardian.sol` | 7 dari 8 | Siapa pun mengganti guardian |
| `salah-guardian-membuka-jeda.sol` | 7 dari 8 | Guardian punya hak terlalu besar |
| `salah-pause-hanya-guardian.sol` | 5 dari 8 | Owner tidak bisa menjeda |
| `salah-tx-origin.sol` | 5 dari 8 | Pemeriksaan dengan `tx.origin` |
| `salah-lupa-jeda-setoran.sol` | 7 dari 8 | Setoran tetap terbuka |
| `salah-tarik-ikut-dijeda.sol` | 7 dari 8 | Penarikan ikut tertutup |
| `salah-potong-satu-persen.sol` | 5 dari 8 | Biaya token ditebak |
| `salah-isi-celengan.sol` | 7 dari 8 | Token salah kirim menjadi milik penyetor berikutnya |
| `salah-selisih-tanpa-kunci.sol` | 7 dari 8 | Setoran tercatat dua kali |
| `salah-tanpa-kunci-di-tarik.sol` | 7 dari 8 | Tarik di dalam tarik |
| `salah-rescue-tanpa-totalsaved.sol` | 7 dari 8 | Owner bisa mengambil tabungan |
| `salah-rescue-batas-tepat.sol` | 7 dari 8 | `>=` menolak jumlah yang tepat |
| `salah-rescue-tolak-semua.sol` | 7 dari 8 | Token salah kirim tersangkut |

Token yang ukurannya berubah sendiri (rebasing) tidak didukung `TokenJar`. Sebutkan satu kalimat.

### Audit di laptop: ClubVault (`proyek/`)

Pelajar menyalin `proyek/` ke `C:\web3\clubvault`, lalu memasang dua pustaka: `forge install foundry-rs/forge-std@v1.18.0` dan `forge install OpenZeppelin/openzeppelin-contracts@v5.6.1`.

Anggota menyetor CLUB dan memegang share. `redeem` menukar share menjadi CLUB, `cashOut` menjualnya menjadi HYPE dari cadangan tim. `README.md` memuat delapan aturan, cakupan, dan perintah. Keadaan awal setiap tes: toko berisi 1.000 HYPE dan 40.000 CLUB (40 CLUB per HYPE), harga terpasang 40, cadangan 500 HYPE.

Alurnya:

1. Baca `README.md` dan `src/ClubVault.sol` dengan empat pertanyaan. Tulis minimal tiga kecurigaan sebelum menulis kode.
2. Tulis `test_Exploit_...` di `test/Exploits.t.sol`. **Tesnya lulus kalau serangannya berhasil.** Periksa kerugian dalam angka.
3. Jalankan `check.ps1`.
4. Isi `AUDIT.md`. Contoh lengkap untuk `HypeBank` ada di bawahnya, dan buktinya di `test/Example.t.sol`.
5. Tambal satu celah, jalankan `check.ps1`, commit, lalu lanjut. Eksploitmu harus gagal dan aturan README tetap berjalan.

**Lima celah** (untuk lead dan `<details>` di akhir pelajaran):

| Celah | Sebab | Eksploit dan angka pasti | Tambalan |
|---|---|---|---|
| A. Hak | `isOperator[msg.sender][member]` terbalik | Penyerang menunjuk Ani sebagai operatornya sendiri, lalu menukar share Ani. Ia membawa 100 dari 100 CLUB. Operator yang sah justru ditolak | Tukar kedua kunci |
| B. Kode orang lain | `cashOut` mengirim HYPE sebelum mencatat, dan `moveShares` tidak terkunci | Ani 300, pencuri 100. Selama HYPE dikirim, share dipindah ke rekannya. Pencuri mendapat 2,5 HYPE dan 100 CLUB. Tersisa 200 CLUB untuk 300 milik Ani | Catat sebelum mengirim |
| C. Pembulatan | `clubPerShare = totalAssets() / totalShares` dipotong lebih dulu | Ani 100, hasil 50, jadi 1,5 CLUB per share dibaca 1. Penyerang menyetor 100 dan membawa 125. Ani tersisa 125, bukan 150 | `assets * totalShares / totalAssets()` |
| D. Harga | `cashOut` memakai harga stok toko | Share senilai 100 HYPE. Beli 20.000 CLUB dengan 1.000 HYPE, harga turun dari 40 ke 10. `cashOut` membayar 400. CLUB dijual kembali seharga 1.000. Untung 300 HYPE dari cadangan tim | `feed.latest()`, tolak kalau lebih tua dari 1 jam |
| E. Setoran pertama | Aset dibaca dari `balanceOf`, tanpa share virtual | Setor 1 wei, kirim 10 CLUB langsung. Ani menyetor 10 dan mendapat 0 share. Penyerang membawa 20 CLUB lebih 1 wei | Share dan aset virtual, atau share yang dikunci selamanya |

Yang tampak mencurigakan tetapi benar: `receive()` terbuka, `redeem` tetap bisa saat dijeda, dan `convertToAssets` membulatkan ke bawah.

Menolak 0 share saja tidak menutup E. Dengan kiriman 5 CLUB, Ani mendapat 1 share dan hanya bisa menarik 7,5 dari 10.

**Petunjuk bertingkat** di `<details>`, tidak urut huruf, tiga lapis per celah: pertanyaan yang mana, fungsi yang mana, urutan panggilannya. Contoh untuk celah C: (1) "Pertanyaan 4. Coba angka yang tidak bulat." (2) "`deposit`, sesudah `addYield`." (3) "Ani menyetor 100, tim membagikan 50. Berapa `clubPerShare`?"

**Tingkat keparahan.** A sampai D tinggi, karena dana bisa diambil langsung. E tinggi atau sedang, tergantung alasannya: serangannya hanya berhasil saat brankas nyaris kosong. Yang dinilai alasannya, bukan katanya.

**Periksa laporan sendiri:** judul menyebut siapa, melakukan apa, dan kenapa. Dampak memuat angka. Orang lain bisa mengulang langkahnya tanpa bertanya. Saran menutup sebab, bukan hanya eksploitmu. Ada daftar yang tidak diperiksa.

#### Yang diperiksa `check.ps1`

| Bagian | Hasil yang mungkin |
|---|---|
| Eksploit | "terbukti, celah X", "belum berhasil di brankas asli", "juga lulus di brankas yang aman, jadi belum membuktikan celah", atau "berhasil di brankas asli, tetapi tidak di brankas yang hanya punya satu celah" |
| Tambalan | Eksploit yang masih berhasil, jumlah celah tertutup tanpa menyebut yang mana, dan jumlah aturan README yang berjalan (7 dari 10 di awal). Nama aturan disebut kalau rusak karena perubahan pelajar, atau kalau kelima celah sudah tertutup |

Skrip ini tidak mengubah file pelajar. Versi dipilih lewat variabel lingkungan `VAULT`, dan dihapus lagi di akhir. Satu kali jalan sekitar 20 detik.

#### Hasil uji

| Yang diuji | Hasil |
|---|---|
| Tes milik tim di kontrak yang bocor | 5 dari 5 lulus |
| Lima eksploit acuan di kontrak asli | Semua berhasil |
| Lima eksploit acuan di lima versi satu celah | Masing-masing berhasil tepat di satu versi |
| Lima eksploit acuan di versi aman | Semua gagal |
| Eksploit bentuk lain: inflasi lewat `addYield`, korban mendapat 1 share, kaki tangan menguangkan juga, hasil 99% | Dikenali sebagai celah yang benar |
| Eksploit yang memakai A dan D sekaligus | Dilaporkan memakai dua celah |
| Tes kosong, dan perilaku yang memang diizinkan | Ditolak sebagai bukti |
| Kerangka awal | 0 dari 5 terbukti, 0 dari 5 tertutup |
| File eksploit yang tidak bisa di-compile | Pesan compiler ditampilkan, skrip berhenti dengan kode 1 |

| Tambalan | Lulus dari 15 | Yang rusak |
|---|---|---|
| `benar-virtual`, `benar-offset-oz`, `benar-share-mati`, `benar-guard-di-moveShares`, `benar-baca-ulang`, `benar-harga-terbesar` | 15 | |
| `salah-dua-arah-operator` | 14 | Celah A masih terbuka |
| `salah-hapus-operator` | 14 | Operator yang sah ditolak |
| `salah-hanya-dompet-biasa` (`tx.origin`) | 12 | Kontrak tidak bisa menjadi anggota, dan dua aturan lain |
| `salah-pakai-transfer` | 14 | Dompet kontrak tidak bisa menerima HYPE |
| `salah-bulat-ke-atas` | 12 | Hasil bocor ke penyetor baru, C dan E terbuka |
| `salah-hanya-tolak-nol` | 14 | E masih terbuka |
| `salah-skala-1e18` | 14 | E masih terbuka |
| `salah-tanpa-umur-harga` | 14 | Harga lebih dari 1 jam diterima |
| `salah-umur-tepat-satu-jam` | 14 | Harga tepat 1 jam ditolak |
| `salah-jeda-menutup-redeem` | 14 | Anggota terkunci saat dijeda |

"Celah yang tertutup" berarti serangan yang dicoba `check/Attacks.t.sol` tidak lagi merugikan siapa pun. Itu bukan bukti bahwa kontraknya aman, dan pelajaran harus mengatakannya.

**Tantangan:** tambahkan invariant dari modul 8 yang akan menangkap minimal dua dari lima celah, lalu tunjukkan ia gagal di `test/versi/Original.sol`. Belum ada kunci jawaban.

## Visual

### 1. `TumpukanPanggilan`

**Pertanyaan:** kode siapa yang sedang berjalan, dan apa yang belum dicatat?

Tiga panel yang bergerak bersama: tumpukan panggilan (yang paling atas sedang berjalan), isi dan catatan bank, dan kode dengan baris aktif. Pelajar memilih versi bank, lalu maju per langkah. Sebelum setiap percobaan masuk lagi, tombol maju tertahan sampai pelajar menebak "masuk" atau "ditolak".

Keadaan awal: Ani menyimpan 4 HYPE, kontrak Budi 2 HYPE. Bank berisi 6. Budi menarik semua miliknya. Saat HYPE tiba, `receive()` mencoba tiga pintu: `withdrawAll()` lagi, `join()` di `Club` (kontrak lain, syaratnya catatan minimal 2 HYPE), lalu `transfer()` ke rekannya.

Keadaan di dalam `receive()`, sebelum percobaan:

| Versi | Isi bank | HYPE di Budi | Catatan Budi | Kunci |
|---|---|---|---|---|
| Kunci di `withdrawAll` saja | 4 | 2 | 2 | menyala |
| Kunci di dua fungsi | 4 | 2 | 2 | menyala |
| Kunci di dua fungsi, catat dulu | 4 | 2 | 0 | menyala |

Hasilnya:

| Versi | `withdrawAll` lagi | `join` di Club | `transfer` ke rekan | Akhirnya |
|---|---|---|---|---|
| Kunci di `withdrawAll` saja | Ditolak, "locked" | **Masuk** | **Masuk** | Catatan rekan 2. Ia menarik, bank tersisa 2, padahal catatan Ani 4 |
| Kunci di dua fungsi | Ditolak, "locked" | **Masuk** | Ditolak, "locked" | Bank aman, tetapi Club menerima anggota yang sudah menarik semua uangnya |
| Kunci di dua fungsi, catat dulu | Ditolak, "locked" | Ditolak, "save 2 HYPE first" | Ditolak, "locked" | Semua benar |

Versi pembanding tanpa kunci, hanya untuk `withdrawAll` berulang: isi bank 6, 4, 2, 0. Kontrak Budi 0, 2, 4, 6. Catatan Ani tetap 4.

Semua angka dari forge (`jawaban/Trace.t.sol` dan `Visual.t.sol`). Kontraknya `contoh/CallStack.sol`.

**Penyederhanaan:** kunci digambar sebagai `bool` di storage supaya terlihat. OpenZeppelin memakai transient storage. Gas tidak ditampilkan. Percobaan yang gagal ditangkap `try/catch`. Tanpa itu, seluruh penarikan batal.

### 2. `GeserHarga`

**Pertanyaan:** berapa untungnya menggeser harga, dan apa yang membuatnya tidak menguntungkan?

Sebuah meja (`Desk`) menjual CLUB seharga harga stok toko. Penyerang menjual CLUB ke toko dulu, membeli dari meja dengan 100 HYPE, lalu membeli kembali CLUB-nya dari toko. Arahnya sengaja kebalikan dari celah D, supaya audit tidak bocor.

Kontrol: jumlah CLUB yang dijual lebih dulu, ukuran toko (1 kali atau 10 kali), dan sumber harga meja (stok toko atau harga terpasang 40). Pelajar menebak untungnya sebelum tombol jalan aktif.

Toko awal 1.000 HYPE dan 40.000 CLUB. Tanpa serangan, 100 HYPE membeli 4.000 CLUB.

| Dijual dulu | HYPE diterima | Harga sesudahnya | CLUB dari meja | Untung |
|---|---|---|---|---|
| 0 | 0 | 40 | 4.000 | 0 |
| 10.000 | 200 | 62,5 | 6.250 | 2.250 |
| 20.000 | 333,33 | 90 | 9.000 | 5.000 |
| 40.000 | 500 | 160 | 16.000 | 12.000 |

Toko 10 kali lebih besar:

| Dijual dulu | HYPE diterima | Harga sesudahnya | CLUB dari meja | Untung |
|---|---|---|---|---|
| 10.000 | 243,90 | 42,025 | 4.202,5 | 202,5 |
| 20.000 | 476,19 | 44,1 | 4.410 | 410 |
| 40.000 | 909,09 | 48,4 | 4.840 | 840 |

Dengan harga terpasang, meja selalu memberi 4.000 dan untungnya 0. Rumus untuk uji silang: `harga = 40 * (1 + x / stokCLUB)^2`.

Yang harus terlihat: toko yang lebih besar mengurangi untung, tetapi tidak menghapusnya. Yang menghapusnya adalah sumber harga lain.

**Penyederhanaan:** toko tidak memungut biaya, jadi penyerang mendapat kembali tepat CLUB yang dijualnya. Meja punya stok tanpa batas. Harga terpasang dianggap jujur dan baru, padahal bisa basi atau salah. Rumus toko dibahas di modul 10.

Hitungan toko dijalankan di forge. Pembelian dari meja dihitung sebagai `100 * harga`, tanpa kontrak `Desk`.

## Wawancara

1. **"Bagaimana kamu mulai memeriksa kontrak yang belum pernah kamu lihat?"** Poin: baca aturan dan siapa yang dipercaya. Daftar fungsi yang mengubah keadaan dan siapa pemanggilnya. Ikuti uang dan panggilan keluar. Tanyakan asal setiap angka. Tulis kecurigaan, lalu buktikan dengan tes.
2. **"Kontrak ini sudah memakai `nonReentrant`. Apakah aman dari reentrancy?"** Poin: periksa semua fungsi yang memakai catatan yang sama. Periksa kontrak lain yang membacanya. Mencatat sebelum mengirim tetap perlu. Sebut kasus Vyper.
3. **"Kenapa harga dari satu pool berbahaya, dan apa gantinya?"** Poin: satu transaksi bisa menggeser dan mengembalikannya. Beri angka. Oracle dengan batas umur, atau rata-rata menurut waktu. Penggantinya juga punya risiko: basi, berhenti, atau pemasangnya disusupi.
4. **"Ke arah mana kamu membulatkan?"** Poin: sisa ditanggung orang yang sedang bertransaksi, bukan yang tinggal. Kali sebelum bagi. Balancer menunjukkan bahwa selisih kecil bisa diulang, dan bahwa aturan umum saja tidak cukup.
5. **"Ceritakan satu temuanmu."** Poin: siapa rugi, berapa, langkah singkat, sebab, tambalan, dan bagaimana kamu tahu tambalannya tidak merusak yang lain.

## Keputusan lead dan yang belum pasti

- Jumlah celah disebut oleh `check.ps1`, dengan peringatan bahwa audit sungguhan tidak memberinya.
- Lab 2 tetap lima aturan.
- `jawaban/` disimpan di folder modul. Pelajaran tidak menautkannya.
- Visual diimpor tanpa props: `./visual/TumpukanPanggilan` dan `./visual/GeserHarga`.
- Tantangan invariant tidak punya kunci jawaban. Sebutkan itu, dan beri cara memeriksanya sendiri.

### Belum dijalankan

- `forge install` untuk kedua pustaka di komputer pengguna. Di sini pustakanya disalin dari folder lain. Kemungkinan gangguannya sama dengan modul 8: `Filename too long`.
- `check.ps1` di folder `C:\web3\clubvault` dan dari jendela PowerShell pengguna. Di sini dijalankan dari folder sementara, dengan `-ExecutionPolicy Bypass`.
- Kedua visual, karena komponennya belum ada. Yang sudah diuji hanya angkanya.
- Penjelajah di browser. Urutan panggilannya diuji langsung di mesin lab, tanpa mengirim HYPE ke `SavingsWallet`.
- Contoh `tx.origin` dan harga basi yang berdiri sendiri. Keduanya hanya muncul di jawaban salah lab 2 dan tambalan salah.
- Tantangan invariant.

### Belum pasti

- Apakah lima celah cukup sulit ditemukan pemula tanpa petunjuk, dan berapa lama auditnya. Ini perlu dilihat penguji.
- Celah keenam yang tidak disengaja. Belum ada fuzz atau invariant yang dijalankan terhadap versi amannya.

## Perbaikan dari uji pemula (2026-12-26)

- `test_Closed_5` sekarang juga mencoba brankas yang disusutkan lewat `redeem` dan hasil yang dibagikan saat brankas kosong. Sebelumnya, setoran pertama minimum lulus 5 dari 5 padahal penyetor berikutnya masih rugi 49,5 dari 199 CLUB. Menolak setoran baru dihitung aman.
- Diuji ulang dengan forge 1.11.0: 7 tambalan acuan yang benar mendapat 5/5 dan 10/10, dan 10 yang salah semuanya tertangkap.
