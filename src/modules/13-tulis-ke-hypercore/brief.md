# Brief modul 13: Tulis ke HyperCore

Modul 12 membaca HyperCore dari kontrak. Di modul ini kontrak mengirim aksi ke HyperCore dan memindahkan uang ke dua arah. Kesulitannya bukan memanggil CoreWriter, karena itu satu baris. Kesulitannya ada di tiga tempat: byte yang salah tidak memberi galat, hasilnya baru ada sesudah transaksi selesai, dan aksi bisa gagal sementara transaksi EVM-nya berhasil.

`HL/` = https://hyperliquid.gitbook.io/hyperliquid-docs/

## Tujuan

Setelah modul ini pelajar bisa:

1. Menyusun payload CoreWriter byte demi byte, dan membaca payload orang lain sampai ke tiap field.
2. Mengubah harga, ukuran, dan jumlah uang ke satuan yang diminta tiap aksi, lalu menolak nilai yang pasti ditolak HyperCore.
3. Menjelaskan urutan kejadian dari transaksi EVM sampai hasil di Core, dan apa yang terlihat kontrak di setiap titik.
4. Menulis kontrak yang mengirim, menunggu, lalu memeriksa hasil lewat precompile, termasuk saat aksinya gagal.
5. Memindahkan HYPE dan USDC antara EVM dan Core tanpa membakar sisa desimal atau mengirim ke alamat yang salah.
6. Menghitung total aset yang tersebar di EVM, di Core, dan di jalan, tanpa menghitung ganda.
7. Menilai keamanan kontrak yang punya akun Core: siapa yang bisa mengirim aksi, dan apakah uangnya bisa ditarik kembali.

**Hasil nyatanya:** `ActionEncoder` yang menghasilkan payload yang sama persis dengan pesanan sungguhan di mainnet, dan `StakeDesk` yang tetap benar saat aksinya gagal.

| Di luar cakupan | Tempatnya |
|---|---|
| Cara kerja read precompile, skala harga baca, `evmExtraWeiDecimals` | modul 12, dirujuk saja |
| Dua jenis blok, chain ID, deploy | modul 11 |
| Exchange API, tanda tangan, API wallet dari Python | modul 14 |
| Vault dengan share, deposit, oracle, dan order | modul 16. Jangan menulis kode yang menjawabnya |
| Menautkan token baru, HIP-3, outcome | cukup disebut di tabel aksi |
| Saran membeli, menjual, atau memakai leverage | tidak dibahas |

## Keputusan rancangan

| Keputusan | Alasan |
|---|---|
| Mulai dari payload mainnet yang sudah jadi, lalu dibongkar | Pelajar melihat bahwa 228 byte itu hanya kepala 4 byte dan tujuh kata, sebelum menulis `abi.encodePacked` |
| Lab 1 hanya menyusun, tidak mengirim | Byte bisa diperiksa satu per satu, dan pesan gagalnya menunjuk ke field |
| Lab 2 memakai HYPE dan staking, bukan order | Tiga perpindahan yang sederhana sudah memuat semua kesulitannya: satu lewat transfer, dua lewat aksi. Order membawa harga dan isi sebagian, dan itu bagian `HypeVault` |
| Satu kiriman pada satu waktu | Hasil dibaca dari perubahan saldo. Dengan dua kiriman, perubahan itu tidak bisa dipisah |
| Core tiruan ditulis dalam Solidity di `tes.sol` | Mesin tidak perlu diubah. Pelajar bisa membacanya sebagai ringkasan perilaku Core |
| Batas tunggu 60 detik | Docs hanya menulis "a few seconds". 60 detik adalah pilihan kontrak ini. Pelajaran harus menyebutnya begitu |
| Dua visual, tanpa visual saldo | Saldo di jalan cukup dengan tabel di bagian 8, lalu dikerjakan di lab 2 |

## Fakta

"RPC" berarti `https://rpc.hyperliquid.xyz/evm` (mainnet). "Explorer API" berarti `https://rpc.hyperliquid.xyz/explorer`, dan "info API" berarti `https://api.hyperliquid.xyz/info`.

### CoreWriter

| Fakta | Sumber | Dicek |
|---|---|---|
| Alamatnya `0x3333333333333333333333333333333333333333`, fungsinya `sendRawAction(bytes)`. Kodenya ada di mainnet dan testnet dengan panjang yang sama | HL/for-developers/hyperevm/interacting-with-hypercore, lalu `eth_getCode` | 2026-12-27 |
| Bytecode memutar loop kosong 400 kali, lalu menerbitkan `RawAction(address indexed user, bytes data)` dengan `user` = `msg.sender`. Isi payload tidak diperiksa sama sekali | Diuji: bytecode mainnet, tersimpan di `src/mesin/core-writer.ts` | 2026-12-27 |
| Payload kosong dan nomor aksi 999 juga diterima dan menerbitkan event | Diuji: fork mainnet blok 54960400 dan mesin web | 2026-12-27 |
| Docs: membakar "~25,000 gas before emitting a log", dan panggilan dasar sekitar 47.000 | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |
| Estimasi seluruh transaksi: payload kosong 46.627, aksi 4 47.457, aksi 7 47.884, aksi 1 49.922 | Diuji: `eth_estimateGas` RPC mainnet | 2026-12-27 |
| Dari dalam kontrak, tanpa biaya dasar transaksi: 27.990 untuk payload kosong dan 30.259 untuk pesanan. Dengan `gas: 20_000` panggilannya gagal | Diuji: fork mainnet blok 54960400, `isolate = false` | 2026-12-27 |
| Payload: byte 0 versi `0x01`, byte 1 sampai 3 nomor aksi big-endian, sisanya `abi.encode` dari field | HL/for-developers/hyperevm/interacting-with-hypercore, sama dengan https://raw.githubusercontent.com/hyperliquid-dev/hyper-evm-lib/main/src/CoreWriterLib.sol | 2026-12-27 |
| 499 event dari sampel mainnet semuanya memakai versi `01`. Panjang payload: aksi 1 228 byte, aksi 6 100, aksi 7 68, aksi 9 100, aksi 11 68, aksi 12 68, aksi 13 196, aksi 15 100, aksi 16 68 | Diuji: `eth_getLogs` RPC mainnet, antara lain blok 54957806 sampai 54959055 | 2026-12-27 |
| Paling sering di sampel itu: aksi 6 (235), 15 (108), 13 (93), 1 (44), 7 (10). Aksi 2, 3, 4, 5, 8, 10, dan 17 tidak muncul | Diuji: `eth_getLogs` RPC mainnet, sampel yang sama | 2026-12-27 |

### Nilai di dalam aksi

| Fakta | Sumber | Dicek |
|---|---|---|
| `limitPx` dan `sz` = angka manusia x 10^8, untuk semua aset. Pesanan 158310000000 dan 1430000 tercatat di HyperCore sebagai 1583,1 dan 0,0143 | HL/for-developers/hyperevm/interacting-with-hypercore, dicocokkan dengan info API untuk pesanan di blok 54958991 | 2026-12-27 |
| `encodedTif`: 1 Alo, 2 Gtc, 3 Ioc. `cloid` 0 berarti tanpa cloid | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |
| Asset ID: perp memakai index, spot 10000 + index, perp HIP-3 100000 + dex x 10000 + index, outcome 100000000 + 10 x outcome + sisi | HL/for-developers/api/asset-ids | 2026-12-27 |
| Harga paling banyak 5 angka penting, dan paling banyak `6 - szDecimals` desimal untuk perp atau `8 - szDecimals` untuk spot. Harga bulat selalu boleh. Ukuran paling banyak `szDecimals` desimal | HL/for-developers/api/tick-and-lot-size | 2026-12-27 |
| Aksi 7 memakai 6 desimal: `30000000` berarti 30 USD. Spot USDC memakai 8 desimal: aksi 6 token 0 `15490000000` berarti 154,9 USDC | Diuji: payload mainnet dicocokkan dengan info API | 2026-12-27 |
| `maxFeeRate` aksi 12 memakai desibasis poin: 10 berarti 0,01% | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |

### Waktu

| Fakta | Sumber | Dicek |
|---|---|---|
| Urutan: blok L1, blok EVM, transfer EVM ke Core, lalu aksi CoreWriter | HL/for-developers/hyperevm/interaction-timings | 2026-12-27 |
| Aksi CoreWriter "are delayed onchain for up to a few seconds", supaya HyperEVM tidak menjadi jalan pintas melewati mempool L1 | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |
| Setiap aksi tampil dua kali di explorer L1: saat masuk antrean dan saat dijalankan | HL/for-developers/hyperevm/interacting-with-hypercore, terlihat di explorer API | 2026-12-27 |
| Terukur pada 27 pesanan: 338 sampai 505 ms sesudah timestamp blok EVM. Timestamp blok hanya teliti sampai 1 detik | Diuji: RPC mainnet dan info API | 2026-12-27 |
| Satu contoh: antrean di blok L1 1272286616 (+34 ms), dijalankan di blok 1272286621 (+370 ms). Jarak 4 sampai 5 blok L1 juga terlihat pada aksi 6, 7, dan 13 | Diuji: explorer API | 2026-12-27 |
| Precompile memberi keadaan saat blok EVM dibangun. Jadi aksi dan transfer dari satu blok tidak terlihat di blok itu juga | HL/for-developers/hyperevm/interacting-with-hypercore, dan README https://github.com/hyperliquid-dev/hyper-evm-lib | 2026-12-27 |
| Akun pengirim harus sudah ada di Core sebelum blok EVM dibangun. Transfer yang membuat akun itu di blok yang sama tidak menolong: aksinya tetap ditolak | HL/for-developers/hyperevm/interaction-timings | 2026-12-27 |
| **Docs bertentangan** soal transfer EVM ke Core. Satu halaman: di blok L1 yang sama, langsung sesudah blok EVM. Halaman lain: menunggu blok EVM berikutnya dengan timestamp minimal 400 ms kemudian. Kode yang benar tidak bergantung pada salah satunya | HL/for-developers/hyperevm/interaction-timings, lalu HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers | 2026-12-27 |

### Aksi yang gagal

| Fakta | Sumber | Dicek |
|---|---|---|
| Docs meminta kontrak menganggap setiap aksi CoreWriter bisa gagal. Halaman itu tidak memuat daftar sebabnya | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |
| Event terbit dan transaksi EVM berhasil, baik aksinya diterima HyperCore maupun tidak | https://docs.chainstack.com/docs/hyperliquid-corewriter.md | 2026-12-27 |
| Contoh nyata: aksi 7 `43271995, false`, yaitu 43,271995 USD dari perp ke spot. Transaksi EVM berstatus 1, gas 50.999, satu event | Diuji: RPC mainnet blok 54951682, 2026-12-26 18:01:58 UTC | 2026-12-27 |
| Hasil aksi itu di HyperCore, 483 ms kemudian: `Insufficient balance for withdrawal.` | Diuji: explorer API blok L1 1272186495 | 2026-12-27 |
| Galat lain yang terlihat pada aksi sistem: `Builder has insufficient balance to be approved.` dan `Borrow/Lend error: Minimum amount supplied is $1`. Asal yang kedua dari aksi 15 belum dipastikan | Diuji: explorer API blok L1 1271786855 dan 1272193442 | 2026-12-27 |
| Sebab penolakan pesanan di API: tick, nilai di bawah 10 dolar, margin kurang, reduce-only yang menambah posisi, ALO yang langsung cocok, IOC tanpa lawan, saldo spot kurang, harga terlalu jauh dari oracle, batas posisi, batas open interest | HL/for-developers/api/error-responses | 2026-12-27 |
| Mengirim spot ke diri sendiri selalu gagal. Menarik dari vault sebelum `lockedUntilTimestamp` (milidetik) juga gagal | https://raw.githubusercontent.com/hyperliquid-dev/hyper-evm-lib/main/src/CoreWriterLib.sol | 2026-12-27 |

### Transfer Core dan EVM

| Fakta | Sumber | Dicek |
|---|---|---|
| Alamat sistem token: byte pertama `0x20`, sisanya nol, dan nomor token di ujung (big-endian). HYPE pengecualian: `0x2222222222222222222222222222222222222222` | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers | 2026-12-27 |
| HYPE ke Core: kirim HYPE ke `0x2222…2222`. `receive()`-nya menerbitkan `Received(address indexed user, uint256 amount)`. Bisa dari EOA maupun kontrak | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers, dijalankan di fork mainnet | 2026-12-27 |
| Token tertaut ke Core: `transfer` ERC-20 ke alamat sistemnya. Core membaca event `Transfer`, dan mengkreditkan pengirimnya | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers | 2026-12-27 |
| Core ke EVM: aksi 13 (sendAsset) ke alamat sistem. Penerima di EVM adalah alamat yang sama dengan pengirimnya. Transfer menunggu blok EVM berikutnya | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers, HL/for-developers/hyperevm/interaction-timings | 2026-12-27 |
| Biaya Core ke EVM: 200 ribu gas pada base fee blok berikutnya. Ledger USDC mencatat `nativeTokenFee` 0,00002 HYPE | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers, dan info API | 2026-12-27 |
| Untuk token selain HYPE, kontrak perlu sedikit HYPE di Core sebagai biaya. Tanpa itu transfernya gagal | https://raw.githubusercontent.com/hyperliquid-dev/hyper-evm-lib/main/src/CoreWriterLib.sol, komentar kode | 2026-12-27 |
| HYPE tiba di EVM lewat transaksi sistem dari `0x2222…2222`: `value` terisi, `input` kosong, batas gas 30.000, gas price 0. Kontrak penerima wajib punya `receive()` | Diuji: RPC mainnet blok 54959791, satu contoh | 2026-12-27 |
| Dari 30.000 itu tersisa sekitar 9.000 gas untuk `receive()`. `receive()` yang menulis slot storage baru gagal dengan 9.000 gas, dan yang kosong berhasil | Turunan: 30.000 - 21.000, lalu diuji di forge | 2026-12-27 |
| Sisa yang tidak bulat dibakar, nilainya di bawah 1 satuan Core. `evmExtraWeiDecimals` antara -2 dan 18 | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers | 2026-12-27 |
| Tidak ada pemeriksaan bahwa alamat sistem punya cukup token, dan kontrak tertaut boleh berisi kode apa pun | HL/for-developers/hyperevm/hypercore-less-than-greater-than-hyperevm-transfers | 2026-12-27 |
| Kontrak yang bisa mengirim ke Core tetapi tidak punya fungsi untuk menariknya kembali meninggalkan aset yang tidak bisa diambil | README https://github.com/hyperliquid-dev/hyper-evm-lib | 2026-12-27 |

### Akun Core, staking, dan mode akun

| Fakta | Sumber | Dicek |
|---|---|---|
| Transaksi pertama ke akun Core baru dikenai biaya 1 token quote. Akun yang belum aktif tidak bisa mengirim aksi CoreWriter. Deployer bisa mengaktifkan kontrak dengan mengirim ke alamatnya di Core | HL/for-developers/api/activation-gas-fee | 2026-12-27 |
| Spot ke saldo staking langsung. Saldo staking ke spot lewat antrean 7 hari, paling banyak 5 penarikan tertunda per alamat. Delegasi terkunci 1 hari | HL/hypercore/staking | 2026-12-27 |
| `0x805` memberi delegated, undelegated, totalPendingWithdrawal, dan nPendingWithdrawals, dengan 8 desimal | HL/for-developers/hyperevm/interacting-with-hypercore, L1Read.sol | 2026-12-27 |
| Pada unified account dan portfolio margin, saldo dan hold dibaca di sisi spot, dan state tiap dex perp tidak bermakna sendiri. Apakah aksi 7 berlaku di mode itu tidak ditulis | HL/trading/account-abstraction-modes | 2026-12-27 |

### USDC dan CCTP

| Fakta | Sumber | Dicek |
|---|---|---|
| USDC asli di HyperEVM: `0xb88339cb7199b77e23db6e890353e22632ba630f` | HL/hypercore/usdc | 2026-12-27 |
| USDC tidak memakai alamat sistem untuk masuk ke Core, tetapi `CoreDepositWallet` `0x6B9E773128f453f5c2C60935Ee2DE2CBc5390A24` (testnet `0x0B80659a4076E9E93C7DbE0f10675A16a3e5C206`) | HL/for-developers/api/usdc | 2026-12-27 |
| Caranya `approve`, lalu `deposit(uint256 amount, uint32 destinationDex)`. Tujuan 0 berarti perp, `type(uint32).max` berarti spot. `depositFor` mengkreditkan alamat lain. Kontraknya bisa dijeda operatornya | https://raw.githubusercontent.com/circlefin/hyperevm-circle-contracts/master/src/CoreDepositWallet.sol | 2026-12-27 |
| Kode kontrak memotong 1 USDC kalau penerima belum punya akun Core, dan revert kalau jumlahnya tidak lebih besar dari itu. Docs Circle menulis biaya itu tidak dipungut Circle dan baru dikenakan di aksi keluar pertama. Keduanya bertentangan | https://raw.githubusercontent.com/circlefin/hyperevm-circle-contracts/master/src/CoreDepositWallet.sol, lalu cuplikan pencarian https://developers.circle.com/cctp/concepts/cctp-on-hypercore | 2026-12-27 |
| `transfer` USDC langsung ke CoreDepositWallet tidak dihitung sebagai deposit, dan uangnya terjebak permanen | Cuplikan pencarian https://developers.circle.com/cctp/references/coredepositwallet-contract-interface | 2026-12-27 |
| CCTP adalah cara yang dianjurkan untuk USDC dari chain lain. Bridge lama lewat Arbitrum sudah tidak dianjurkan | HL/for-developers/api/usdc | 2026-12-27 |
| HyperEVM adalah domain CCTP 19. Dari chain lain, `depositForBurnWithHook` ke CctpForwarder bisa langsung mengisi akun Core. Biaya penerusannya 0,20 USDC | Cuplikan pencarian https://developers.circle.com/cctp/concepts/cctp-on-hypercore dan https://developers.circle.com/cctp/concepts/forwarding-service | 2026-12-27 |

### Keamanan

| Fakta | Sumber | Dicek |
|---|---|---|
| Temuan audit nyata, tingkat tinggi: nomor token tertukar dengan asset ID, sehingga aset tidak bisa diselamatkan | https://www.openzeppelin.com/news/sponsored-periphery-audit | 2026-12-27 |
| Temuan sedang di audit yang sama: siapa pun bisa memicu aktivasi akun sampai dana aktivasinya habis, dan sisa kecil tertinggal karena tick, minimum, dan biaya | https://www.openzeppelin.com/news/sponsored-periphery-audit | 2026-12-27 |
| Dua galat lain yang dilaporkan klien di audit itu: lupa menambah 10000 untuk pesanan spot, dan harga spot yang mengabaikan `szDecimals` | https://www.openzeppelin.com/news/sponsored-periphery-audit | 2026-12-27 |
| Aksi 9 mendaftarkan API wallet. Nama kosong berarti menjadi agent utama akun itu | HL/for-developers/hyperevm/interacting-with-hypercore | 2026-12-27 |

## Angka rujukan

### Daftar aksi

Dari docs (HL/for-developers/hyperevm/interacting-with-hypercore, 2026-12-27). Kolom terakhir berisi bukti di luar docs. Di pelajaran tampilkan aksi 1, 4, 5, 6, 7, 11, dan 13. Sisanya dilipat.

| No | Aksi | Field berurutan | Catatan | Bukti |
|---|---|---|---|---|
| 1 | Limit order | `uint32 asset, bool isBuy, uint64 limitPx, uint64 sz, bool reduceOnly, uint8 encodedTif, uint128 cloid` | harga dan ukuran x 10^8 | mainnet |
| 2 | Vault transfer | `address vault, bool isDeposit, uint64 usd` | | pustaka |
| 3 | Token delegate | `address validator, uint64 wei, bool isUndelegate` | HYPE, 8 desimal | pustaka |
| 4 | Staking deposit | `uint64 wei` | spot ke saldo staking | pustaka |
| 5 | Staking withdraw | `uint64 wei` | antrean 7 hari | pustaka |
| 6 | Spot send | `address destination, uint64 token, uint64 wei` | nomor token, bukan asset ID | mainnet |
| 7 | USD class transfer | `uint64 ntl, bool toPerp` | 6 desimal | mainnet |
| 8 | Finalize EVM contract | `uint64 token, uint8 variant, uint64 createNonce` | menautkan token | pustaka |
| 9 | Add API wallet | `address wallet, string name` | nama kosong = agent utama | mainnet |
| 10 | Cancel by oid | `uint32 asset, uint64 oid` | | pustaka |
| 11 | Cancel by cloid | `uint32 asset, uint128 cloid` | | mainnet |
| 12 | Approve builder fee | `uint64 maxFeeRate, address builder` | 10 = 0,01% | mainnet |
| 13 | Send asset | `address destination, address subAccount, uint32 sourceDex, uint32 destinationDex, uint64 token, uint64 wei` | `type(uint32).max` = spot. Dipakai untuk Core ke EVM | mainnet |
| 14 | tidak ada di tabel docs | | | |
| 15 | Borrow/lend | `uint8 op, uint64 token, uint64 wei` | 0 supply, 1 withdraw. `wei` 0 = sebanyak mungkin | mainnet |
| 16 | Set abstraction | `address user, uint8 abstraction` | 1 nonaktif, 2 unified, 3 portfolio margin | mainnet |
| 17 | Outcome op | `uint8 op, uint32 question, uint32 outcome, uint64 wei` | field yang tidak dipakai harus 0 | docs saja |

### Satu angka, tiga skala

Precompile memakai skala yang bergantung pada aset. Aksi selalu memakai 10^8. Keluaran `CoreReader` modul 12 juga 10^8, jadi bisa langsung dipakai.

| Nilai | Mentah precompile | Harga 8 desimal modul 12 | `limitPx` |
|---|---|---|---|
| BTC perp 49.462 | 494620 | 4946200000000 | 4946200000000 |
| ETH perp 1.583,1 | 158310 | 158310000000 | 158310000000 |
| HYPE spot 69,822 | 69822000 | 6982200000 | 6982200000 |

`158310` sebagai `limitPx` dibaca HyperCore sebagai 0,0015831 dolar.

### Satuan uang

| Uang | Tempat | Desimal | 30 unit ditulis |
|---|---|---|---|
| USDC | ERC-20 di EVM, aksi 7 | 6 | 30000000 |
| USDC | spot Core, aksi 6 dan 13 | 8 | 3000000000 |
| HYPE | spot dan staking Core | 8 | 3000000000 |
| HYPE | EVM | 18 | 30000000000000000000 |

## Pelajaran

| # | Bagian | Gagasan utama |
|---|---|---|
| 1 | Transaksi berhasil, uang tidak pindah | Buka dengan contoh gagal nyata: status 1, satu event, tetapi `Insufficient balance for withdrawal.` Tebak dulu status transaksinya. CoreWriter hanya papan pengumuman: ia menerbitkan event, dan HyperCore membacanya kemudian. Penjelajah |
| 2 | Bongkar satu pesanan | Payload ETH 228 byte dari mainnet. Kepala 4 byte, lalu tujuh kata 32 byte. `encodePacked` untuk kepala, `encode` untuk isi. Visual `PenyusunPayload` |
| 3 | Angka yang diminta tiap aksi | Aksi 7 memakai 6 desimal, spot 8. Harga aksi selalu 10^8, beda dari precompile. Nomor token dan asset ID tidak sama |
| 4 | Harga yang pasti ditolak | Tick dan lot. Kontrak menolak lebih dulu, karena HyperCore tidak akan memberi tahu. **Lab 1** |
| 5 | Kapan aksi dijalankan | Urutan dalam blok, penundaan, alasannya, dan apa yang terlihat di transaksi yang sama. Visual `PerjalananAksi` |
| 6 | Kirim, tunggu, periksa | Tiga keadaan: menunggu, berhasil, gagal. Pilih saldo bukti yang hanya berubah oleh aksimu. Bukti diperiksa sebelum tenggat |
| 7 | Menyeberang ke Core dan kembali | HYPE lewat `0x2222`, token lewat alamat sistem, USDC lewat CoreDepositWallet. Sisa desimal, `receive()`, biaya. CCTP dalam satu paragraf |
| 8 | Uang yang sedang di jalan | Total = EVM + Core + yang di jalan. Kapan yang di jalan berhenti dihitung. Staking singkat: aksi 3, 4, 5. **Lab 2** |
| 9 | Siapa yang memegang akun Core ini | Keamanan: akses, gas, aksi berulang, dan jalan pulang. **Proyek fork** |
| 10 | Wawancara | |

Bagian 3, 5, dan 9 paling banyak sekitar 300 kata. Setiap bagian dibuka dengan masalah, bukan definisi. Semua alamat orang diganti alamat contoh.

### Isi bagian 9

| Risiko | Penjelasan singkat | Yang dilakukan |
|---|---|---|
| Fungsi terbuka yang sampai ke `sendRawAction` | `user` di event adalah kontraknya. Siapa pun yang bisa memicunya menguasai akun Core itu | Akses, dan jangan menerima `bytes` mentah dari luar |
| Aksi 9 | Alamat yang didaftarkan bisa memperdagangkan akun itu tanpa lewat kontrak | Jangan sediakan kecuali memang tujuannya, dan beri akses paling ketat |
| Pemanggil menahan gas | CoreWriter butuh sekitar 28.000 gas. Kalau panggilannya dibungkus `try` atau `call` tanpa memeriksa hasilnya, aksi hilang dan sisa fungsi tetap jalan | Biarkan revert |
| Aksi diulang | Aksi yang dianggap gagal bisa jadi hanya terlambat. Mengirim lagi bisa menggandakannya | Periksa bukti dulu. Untuk pesanan pakai `cloid` |
| Saldo bukti bisa diisi orang | Siapa pun bisa mengirim ke spot kontrak | Pilih saldo yang tidak bisa diubah orang lain, dan catat uang dari saldo, bukan dari hitungan sendiri |
| Tidak ada jalan pulang | Tanpa aksi 10 atau 11, pesanan tidak bisa dibatalkan. Tanpa aksi 6 atau 13, uang tertinggal di Core | Tulis jalan keluarnya sebelum jalan masuknya |
| Akun belum aktif | Aksi pertama hilang | Periksa `0x810` sebelum mengirim |

### Istilah saat pertama muncul

| Istilah | Penjelasan | Bagian |
|---|---|---|
| CoreWriter | Kontrak sistem yang menerbitkan event berisi aksi. HyperCore membaca event itu | 1 |
| payload | Deretan byte yang dikirim, di sini satu aksi lengkap | 1 |
| big-endian | Byte terbesar di depan. Di Python `(7).to_bytes(3, "big")` | 2 |
| `uint24` | Bilangan 3 byte | 2 |
| `abi.encodePacked` | Menyambung nilai tanpa pengisi, sesuai lebar tipenya | 2 |
| cloid | Nomor pesanan buatan pengirim, supaya bisa dicari dan dibatalkan | 2 |
| reduce-only | Pesanan yang hanya boleh mengecilkan posisi | 2 |
| ALO, GTC, IOC | Hanya sebagai maker, berlaku sampai dibatalkan, langsung cocok atau batal | 2 |
| ntl | Notional, di sini jumlah dolar dengan 6 desimal | 3 |
| angka penting | Digit sesudah nol di depan dan di ekor dibuang. 0,001234 punya empat | 4 |
| `enum` | Tipe dengan pilihan bernama. Nomornya mulai dari 0 | 4 |
| L1 | Di docs Hyperliquid berarti chain Hyperliquid sendiri, tempat HyperCore dan HyperEVM berada | 5 |
| hold | Bagian saldo spot yang tertahan pesanan | 6 |
| saldo bukti | Istilah modul ini: saldo yang dipakai untuk menilai aksi berhasil atau tidak | 6 |
| alamat sistem | Alamat khusus tiap token untuk menyeberang | 7 |
| CCTP | Cara Circle memindahkan USDC antar chain: dibakar di asal, dicetak di tujuan | 7 |
| undelegated | HYPE di saldo staking yang belum diserahkan ke validator | 8 |

## Contoh hitungan per bagian

### Bagian 2: payload

Pesanan mainnet, blok 54958991: beli 0,0143 ETH di 1.583,1, IOC, cloid 72135. Panjang `4 + 7 x 32 = 228` byte.

| Byte | Hex (nol di depan disingkat) | Nilai |
|---|---|---|
| 0 | `01` | versi |
| 1-3 | `000001` | aksi 1 |
| 4-35 | `…01` | asset 1, ETH perp |
| 36-67 | `…01` | beli |
| 68-99 | `…24dc02e580` | 158310000000 / 10^8 = 1.583,1 |
| 100-131 | `…15d1f0` | 1430000 / 10^8 = 0,0143 |
| 132-163 | `…00` | bukan reduce-only |
| 164-195 | `…03` | IOC |
| 196-227 | `…0119c7` | cloid 72135 |

Cara Python: `bytes([1]) + (1).to_bytes(3, "big") + b"".join(v.to_bytes(32, "big") for v in fields)`.

Cara Solidity: `abi.encodePacked(uint8(1), uint24(1), abi.encode(...))`. Bentuk ini jawaban aturan 1 lab 1, jadi tampilkan di bagian 2 hanya sebagai kerangka tanpa nomor aksinya, atau lipat.

### Bagian 4: tick dan lot

| Pasar | szDecimals | Nilai | Hasil | Sebab |
|---|---|---|---|---|
| perp | 1 | harga 1234,5 | boleh | 5 angka penting |
| perp | 1 | harga 1234,56 | ditolak | 6 angka penting |
| perp | 1 | harga 0,01234 | boleh | 5 desimal, batas 5 |
| perp | 1 | harga 0,012345 | ditolak | 6 desimal, batas 5 |
| perp | 5 | harga 123456 | boleh | harga bulat |
| perp | 1 | harga 12345,6 | ditolak | 6 angka penting |
| apa pun | 3 | ukuran 1,001 | boleh | 3 desimal |
| apa pun | 3 | ukuran 1,0001 | ditolak | 4 desimal |

### Bagian 6: tiga keadaan

Stake 30 HYPE, `undelegated` sebelum mengirim 0, batas tunggu 60 detik.

| Saat diperiksa | `undelegated` | Keputusan |
|---|---|---|
| transaksi yang sama | 0 | menunggu |
| +2 detik | 30 | berhasil |
| +2 detik | 0 | menunggu, belum tentu gagal |
| +60 detik | 0 | gagal, boleh kirim lagi |
| besok | 30 | berhasil, walaupun tenggat sudah lewat |

### Bagian 7: jalan yang dipakai

| Uang | EVM ke Core | Core ke EVM |
|---|---|---|
| HYPE | kirim HYPE ke `0x2222…2222` | aksi 13 ke `0x2222…2222`, lalu masuk lewat `receive()` |
| Token tertaut | `transfer` ke `0x20…` + nomor token | aksi 13 ke alamat sistem yang sama. Perlu HYPE di Core untuk biaya |
| USDC | `approve`, lalu `deposit` di CoreDepositWallet | aksi 13 ke `0x2000…0000` |

Contoh alamat sistem untuk nomor token 200 (`0xc8`): `0x20000000000000000000000000000000000000c8`.

Sisa: mengirim `1,00000000123 HYPE` = `1000000001230000000` wei. Dibagi 10^10 menjadi 100000000 satuan Core, sisanya `1230000000` wei dibakar.

### Bagian 8: total saat menyeberang

Kontrak punya 100 HYPE di EVM, lalu mengirim 10 ke Core.

| Saat | EVM | Core terlihat | Catatan kiriman | EVM + Core | Selalu tambah 10 | Benar |
|---|---|---|---|---|---|---|
| sebelum | 100 | 0 | tidak ada | 100 | 100 | 100 |
| sesudah kirim, blok sama | 90 | 0 | menunggu | **90** | 100 | 100 |
| tiba, belum diperiksa | 90 | 10 | menunggu | 100 | **110** | 100 |
| sesudah `settle` | 90 | 10 | tidak ada | 100 | 100 | 100 |

Yang di jalan ditambahkan hanya selama belum terlihat di Core. Untuk stake dan unstake tidak ada yang ditambahkan, karena uangnya tidak pernah meninggalkan Core.

Harga dari kesederhanaan ini: kalau orang lain mengirim HYPE ke kontrak tepat saat bridge berjalan, kontrak bisa mengira kirimannya sudah tiba. Totalnya kurang paling banyak sebesar kiriman orang itu, dan benar lagi begitu transfernya tiba.

## Penjelajah

Bagian 1. Pakai `<Penjelajah kode={…} kontrak="ActionSender" client:only="react" />`, dengan kode ini di `contoh/ActionSender.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface ICoreWriter {
    function sendRawAction(bytes calldata data) external;
}

/// Untuk dilihat, bukan untuk dipakai: siapa pun bisa memanggilnya, jadi siapa pun menguasai akun Core kontrak ini.
contract ActionSender {
    ICoreWriter constant CORE_WRITER = ICoreWriter(0x3333333333333333333333333333333333333333);

    /// Diterbitkan CoreWriter, bukan kontrak ini. Ditulis di sini supaya bisa dibaca di layar.
    event RawAction(address indexed user, bytes data);

    /// Aksi 7. ntl memakai 6 desimal: 30 USD = 30000000.
    function sendUsdClassTransfer(uint64 ntl, bool toPerp) external {
        CORE_WRITER.sendRawAction(abi.encodePacked(uint8(1), uint24(7), abi.encode(ntl, toPerp)));
    }

    /// Aksi 999 tidak ada di HyperCore.
    function sendUnknownAction() external {
        CORE_WRITER.sendRawAction(abi.encodePacked(uint8(1), uint24(999), abi.encode(uint64(1))));
    }

    function sendNothing() external {
        CORE_WRITER.sendRawAction("");
    }
}
```

Kode ini memuat jawaban aturan 1 lab 1. Pasang `berisiJawaban`, atau terima bahwa kerangkanya sudah terlihat: aturan 2 sampai 7 tetap harus dikerjakan sendiri.

| Langkah | Panggil | Hasil |
|---|---|---|
| 1 | `sendUsdClassTransfer(30000000, true)` | berhasil, event `data` = `0x01000007…01c9c380…01`, gas 30.579 |
| 2 | `sendUnknownAction()`, tebak dulu | berhasil, `data` mulai `0x010003e7`, gas 29.779 |
| 3 | `sendNothing()`, tebak dulu | berhasil, `data` = `0x`, gas 28.145 |

Kontrak ini tidak punya uang dan tidak punya akun Core. Ketiga panggilannya tetap berhasil. Kolom `user` selalu berisi alamat kontrak, bukan Ani.

## Kuis

| # | Bagian | Pertanyaan | Benar | Salah dan alasannya |
|---|---|---|---|---|
| 1 | 1, tebak dulu | Kontrak memindahkan 43,27 USD dari perp ke spot, tetapi saldonya kurang. Apa status transaksi EVM-nya? | Berhasil, dengan satu event | "Revert": CoreWriter tidak melihat saldo. "Tertunda": transaksi EVM selesai di bloknya |
| 2 | 2 | Payload aksi 7 ditulis dengan `abi.encodePacked` untuk semuanya. Panjangnya? | 13 byte: 4 + 8 + 1 | 68: itu kalau field memakai `abi.encode`. 36: field-nya dua, dan tidak ada pengisi |
| 3 | 3 | `spotBalance` USDC memberi `3000000000`. Berapa `ntl` untuk memindahkan semuanya ke perp? | 30000000 | 3000000000: itu 3.000 USD, dan aksinya gagal diam-diam. 30: `ntl` punya 6 desimal |
| 4 | 3 | Oracle ETH memberi `158310`. Berapa `limitPx` untuk harga itu? | 158310000000 | 158310: menjadi 0,0015831 dolar. 15831000000: memakai 10^7 |
| 5 | 4 | BTC perp, `szDecimals` 5, harga 49.462,5. Diterima? | Tidak, 6 angka penting | "Ya, satu desimal masih boleh": batas desimalnya memang 1, tetapi dua aturan harus lulus. "Ya, harga di atas 10.000 bebas": yang bebas hanya harga bulat |
| 6 | 5 | Kontrak mengirim aksi 7, lalu membaca saldonya di baris berikutnya. Apa yang terlihat? | Saldo lama | "Saldo baru": aksi dijalankan sesudah blok selesai. "Nol": precompile tetap memberi keadaan saat blok dibangun |
| 7 | 6 | Sepuluh detik sesudah stake, `undelegated` belum naik. Apa keputusanmu? | Tetap menunggu sampai tenggat | "Kirim lagi": bisa menjadi dua kali. "Catat gagal": docs hanya menyebut "a few seconds", tanpa batas pasti |
| 8 | 7 | Kontrak mengirim `transfer` USDC langsung ke CoreDepositWallet. Apa yang terjadi? | Uangnya terjebak, bukan deposit | "Masuk ke spot": begitu cara token lain, bukan USDC. "Revert": bagi USDC itu transfer biasa |
| 9 | 8 | 90 HYPE di EVM, 10 sudah terlihat di Core, dan catatan kiriman 10 belum dihapus. Totalnya? | 100 | 110: yang di jalan dihitung dua kali. 90: yang di Core juga milik kontrak |
| 10 | 9 | Fungsi `retry()` boleh dipanggil siapa saja dan mengirim ulang aksi terakhir. Apa bahayanya? | Orang bisa menggandakan aksi, karena yang pertama mungkin hanya terlambat | "Tidak ada, aksinya sama": dua aksi yang sama memindahkan uang dua kali. "Gas pemilik habis": gas dibayar pemanggil |

## Lab

Dua lab: `lab/1-payload` dan `lab/2-kirim-periksa`. Id: `13-tulis-ke-hypercore:1` dan `13-tulis-ke-hypercore:2`. Keduanya sudah lengkap, termasuk `petunjuk.md`, dan sudah ditinjau lead.

### Lab 1: `ActionEncoder` (bagian 4)

**Diberikan:** `enum Tif {Alo, Gtc, Ioc}`, `struct Order {bool isSpot; uint32 index; bool isBuy; uint256 price8; uint256 size8; uint8 szDecimals; bool reduceOnly; Tif tif; uint128 cloid}`, galat `BadTick(uint256 price8)` dan `BadLot(uint256 size8)`, serta `SafeCast`. `price8` dan `size8` adalah angka manusia x 10^8.

**Aturan dan fungsi:**

1. `frame(uint24 actionId, bytes fields)`: versi `0x01`, nomor aksi 3 byte, lalu field.
2. `usdClassTransfer(uint64 spotWei, bool toPerp)`: aksi 7. `spotWei` 8 desimal, `ntl` 6 desimal.
3. `spotSend(address to, uint64 token, uint64 amount)`: aksi 6.
4. `assetId(bool isSpot, uint32 index)`: spot ditambah 10000.
5. `cancelByCloid(bool isSpot, uint32 index, uint128 cloid)`: aksi 11.
6. `checkTickAndLot(bool isSpot, uint256 price8, uint256 size8, uint8 szDecimals)`: revert untuk ukuran nol, ukuran di luar lot, harga nol, desimal terlalu banyak, atau lebih dari 5 angka penting. Harga bulat selalu boleh.
7. `limitOrder(Order)`: aksi 1. Memanggil aturan 6. Angka yang tidak muat `uint64` harus revert.

**Tes berurutan (10):** `test_kerangka`, `test_usd_class_transfer`, `test_spot_send`, `test_batal_dengan_cloid`, `test_tick_dan_lot_sah`, `test_tick_dan_lot_ditolak`, `test_order_perp_beli` (payload mainnet di atas), `test_order_spot_jual`, `test_order_tutup_posisi`, `test_order_memakai_pemeriksaan`. `awal.sol` memberi 9 gagal: `test_tick_dan_lot_sah` hijau karena pemeriksaan kosong menerima semuanya.

Ditambah sesudah uji pemula (2026-12-27): delapan salah lagi, yaitu harga kecil atau besar yang lolos dari angka penting, order spot yang diperiksa dengan batas perp, reduce-only tanpa pemeriksaan, `ntl` yang terpotong atau dibulatkan ke atas, serta cloid dan index yang terpotong di aksi 11.

Pesan gagal menyebut byte atau field, misalnya "30 USDC ke perp: field ntl (byte 4 sampai 35) berisi 3000000000, seharusnya 30000000".

| Salah | Tertangkap oleh |
|---|---|
| `kepala-abi-encode`, `nomor-terbalik`, `nomor-satu-byte`, `tanpa-versi` | 7 tes, mulai dari `test_kerangka` |
| `hanya-aksi-7` | 6 tes, semua yang bukan aksi 7 |
| `ntl-8-desimal`, `selalu-ke-perp` | `test_usd_class_transfer` |
| `field-packed`, `tukar-token-jumlah` | `test_spot_send` |
| `spot-tanpa-10000` | `test_batal_dengan_cloid`, `test_order_spot_jual` |
| `perp-ditambah-10000` | `test_batal_dengan_cloid` dan dua tes order perp |
| `batal-nomor-10` | `test_batal_dengan_cloid` |
| `tif-mulai-nol`, `tukar-harga-ukuran`, `harga-skala-precompile`, `ukuran-skala-lot` | ketiga tes order |
| `selalu-beli` | `test_order_spot_jual`, `test_order_tutup_posisi` |
| `reduce-only-hilang`, `cloid-64` | `test_order_tutup_posisi` |
| `cloid-nol` | `test_order_perp_beli`, `test_order_tutup_posisi` |
| `cast-harga`, `cast-ukuran`, `order-tanpa-periksa` | `test_order_memakai_pemeriksaan` |
| `harga-bulat-ditolak`, `spot-batas-perp`, `nol-di-ekor-dihitung` | `test_tick_dan_lot_sah` |
| `perp-batas-spot`, `tanpa-angka-penting`, `enam-angka-penting`, `ukuran-nol`, `harga-nol` | `test_tick_dan_lot_ditolak` |

`benar-bytes-concat` dan `benar-loop-docs` (loop salin byte seperti contoh docs) harus lulus.

### Lab 2: `StakeDesk` (bagian 8)

Kontrak milik satu orang yang memindahkan HYPE-nya sendiri: EVM ke spot Core, ke saldo staking, dan ke antrean penarikan 7 hari.

**Diberikan:** `enum Kind {None, Bridge, Stake, Unstake}`, `struct Pending {Kind kind; uint64 amount; uint64 balanceBefore; uint64 sentAt}`, konstanta (`HYPE_TOKEN` 150, `EVM_PER_CORE` 1e10, `MAX_WAIT` 60), event `Sent` dan `Settled`, semua galat, `onlyOwner`, `receive()`, serta pembaca `_coreTotal`, `_spot`, `_staking`, dan `_read`.

**Ditulis pelajar:** `bridge`, `stake`, `unstake`, `settle`, `totalHype`, `_start`, `_send`, `_evidence`, `_arrived`.

**Aturan:**

1. `bridge(uint256 evmAmount)`: tolak nol dan jumlah yang bukan kelipatan 10^10 (`BadAmount`). Kirim ke `0x2222…2222`.
2. `stake(uint64)` aksi 4 dan `unstake(uint64)` aksi 5. Tolak lebih dulu kalau saldonya kurang (`NotEnough`): `total - hold` untuk stake, `undelegated` untuk unstake.
3. Ketiganya hanya untuk pemilik, butuh akun Core (`NoCoreAccount`), dan ditolak selama masih ada kiriman (`Busy`).
4. `settle()` boleh dipanggil siapa saja. Bukti ada: berhasil, dan mengembalikan true. Belum ada: `StillWaiting` sebelum 60 detik, sesudah itu gagal dan mengembalikan false. Bridge tidak pernah dianggap gagal karena waktu.
5. `totalHype()` dengan 18 desimal: EVM + semua tempat di Core + bridge yang belum terlihat.

| Jenis | Saldo bukti | Mengapa bukan yang lain |
|---|---|---|
| Bridge | naiknya total HYPE di Core: spot + delegated + undelegated + antrean | Spot saja juga naik saat antrean staking cair |
| Stake | naiknya `undelegated` | Turunnya spot bisa tertutup kiriman orang lain |
| Unstake | turunnya `undelegated` | |

`petunjuk.md` memakai nomor aturan yang ada di komentar `awal.sol`: 1 bridge, 2 stake dan unstake, 3 settle, 4 total. Pakai penomoran itu juga di halaman.

**Core tiruan di `tes.sol`:** `_majukan(detik)` memajukan waktu, mengkreditkan HYPE yang masuk ke `0x2222`, lalu menjalankan `RawAction` yang antre. Aksi yang salah versi, panjang, nomor, atau saldonya dibuang tanpa galat. Penarikan keenam juga dibuang, seperti di HyperCore.

**Tes berurutan (15):** `test_menyeberang`, `test_bridge_menolak_sisa`, `test_bridge_lama_tetap_milik_kita`, `test_antrean_staking_cair_saat_bridge`, `test_stake_berhasil`, `test_stake_gagal`, `test_unstake_berhasil`, `test_unstake_gagal`, `test_berhasil_walau_diperiksa_terlambat`, `test_kiriman_orang_lain_tidak_menutupi_hasil`, `test_satu_kiriman_pada_satu_waktu`, `test_periksa_saldo_sebelum_mengirim`, `test_akun_core_belum_ada`, `test_akses`, `test_total_menghitung_semua_tempat`. `awal.sol` memberi 15 gagal.

| Salah | Tertangkap oleh |
|---|---|
| `lupa-di-jalan` | `test_menyeberang` dan dua tes bridge lain |
| `hitung-ganda` | `test_menyeberang` |
| `stake-dianggap-di-jalan` | `test_stake_berhasil` |
| `lupa-antrean`, `lupa-delegasi`, `kurangi-hold` | `test_total_menghitung_semua_tempat` |
| `bukti-spot-saja` | `test_antrean_staking_cair_saat_bridge` |
| `bukti-stake-dari-spot` | `test_kiriman_orang_lain_tidak_menutupi_hasil` |
| `langsung-berhasil`, `langsung-gagal`, `waktu-saja` | tes stake dan unstake, berhasil dan gagal |
| `gagal-tidak-dilepas`, `tunggu-lebih-lama` | `test_stake_gagal`, `test_unstake_gagal` |
| `bridge-kedaluwarsa` | `test_bridge_lama_tetap_milik_kita` |
| `tenggat-mengalahkan-bukti` | `test_berhasil_walau_diperiksa_terlambat`, `test_bridge_lama_tetap_milik_kita` |
| `unstake-arah-stake`, `unstake-kirim-aksi-4` | `test_unstake_berhasil` |
| `unstake-selalu-berhasil` | `test_unstake_berhasil`, `test_unstake_gagal` |
| `satuan-evm`, `tanpa-versi` | mulai dari `test_stake_berhasil` |
| `tanpa-busy`, `tidak-menghapus` | `test_satu_kiriman_pada_satu_waktu` |
| `sisa-terbakar` | `test_bridge_menolak_sisa` |
| `abaikan-hold`, `tanpa-cek-unstake` | `test_periksa_saldo_sebelum_mengirim` |
| `tanpa-cek-akun` | `test_akun_core_belum_ada` |
| `stake-tanpa-akses`, `unstake-tanpa-akses`, `settle-khusus-pemilik` | `test_akses` |
| `tanpa-receive` | semua tes |

Ditambah sesudah uji pemula: hasil transfer bridge diabaikan, bridge dianggap tiba karena kenaikan berapa pun, stake atau unstake seluruh saldo ditolak, `unstake(0)` diterima, dan batas 61 detik.

`benar-bukti-antrean` (unstake dibuktikan dari naiknya antrean) dan `benar-library-manual` harus lulus.

## Proyek: tes fork hanya-baca

Bagian 9. Sama seperti modul 12: profil `fork`, folder `fork/`, tanpa wallet. Draf jawabannya di `jawaban/CoreWriter.fork.t.sol`. Pelajar menyalin `ActionEncoder` miliknya, lalu menulis lima tes:

1. CoreWriter asli menerbitkan payload pesanan ETH tanpa mengubahnya, dan `user` adalah kontrak tes.
2. Payload kosong diterima.
3. Dengan `gas: 20_000` panggilan gagal, dan `ok` yang tidak diperiksa menyembunyikannya.
4. `0x2222…2222` menerima HYPE dan menerbitkan `Received`.
5. Dengan 9.000 gas, `receive()` kosong berhasil dan `receive()` yang menulis storage gagal.

Tulis di halaman: fork hanya menjalankan sisi EVM. HyperCore tidak ikut berjalan, jadi aksinya tidak pernah dieksekusi dan saldo Core tidak pernah berubah. Angka gas bergantung pada `isolate`: 27.990 dengan `isolate = false`, dan 49.322 kalau setiap panggilan dihitung sebagai transaksi sendiri. Tulis `isolate = false` di profil `fork`.

## Visual

Dua komponen di `visual/`, diimpor tanpa props. Hitungan ada di fungsi murni terpisah, dan tabel di bawah menjadi tesnya.

### `PenyusunPayload` (bagian 2)

**Pertanyaan:** byte mana memuat apa, dan apa yang dibaca HyperCore kalau satu langkah salah?

**Tampilan:** pemilih aksi dan isian dengan angka manusia. Di bawahnya kepala 4 byte dan satu baris per kata 32 byte: nomor byte, nama field, hex dengan nol di depan diredupkan, angka mentah, dan artinya. Menyorot field menyorot byte-nya, dan sebaliknya. Panjang total tampil di atas. Isian yang melanggar tick atau lot tetap disusun, dengan peringatan "HyperCore akan menolaknya, dan CoreWriter tetap menerima".

**Rumus:** mentah = angka manusia x 10^desimal (8, kecuali `ntl` 6). Kata = mentah dalam 64 digit hex. Panjang = `4 + 32 x jumlah field`. Hitung dengan `BigInt` dari teks desimal, jangan lewat pecahan JavaScript.

| Aksi | Isian awal | Kepala | Kata berurutan (hex tanpa nol di depan) | Panjang |
|---|---|---|---|---|
| 7 | 30 USD, ke perp | `01000007` | `1c9c380`, `1` | 68 |
| 6 | ke Citra (`0x…0c174a`), token 0 USDC, 154,9 | `01000006` | `c174a`, `0`, `39b46a480` | 100 |
| 11 | spot index 107, cloid 72135 | `0100000b` | `277b`, `119c7` | 68 |
| 1 | ETH perp 1, beli, 1583,1, 0,0143, IOC, cloid 72135 | `01000001` | `1`, `1`, `24dc02e580`, `15d1f0`, `0`, `3`, `119c7` | 228 |

**Tertutup sampai pelajar menebak:** aksi 7 terbuka sebagai contoh. Untuk aksi 1, tampilkan nama field saja, lalu tanya panjangnya: 116 / **228** / 256. 116 lupa bahwa `bool` dan `uint8` juga mengisi 32 byte. 256 menghitung kepala sebagai satu kata. Sakelar kesalahan dan aksi lain terbuka sesudah menjawab.

**Sakelar kesalahan**, satu per satu. Tampilkan byte yang berubah dan apa yang dibaca HyperCore:

| Sakelar | Berlaku untuk | Hasil |
|---|---|---|
| Field ikut dipadatkan | aksi 7 | `0x010000070000000001c9c38001`, 13 byte |
| Kepala memakai `abi.encode` | aksi 7 | 128 byte, byte 0 menjadi `00`: versi salah |
| Nomor aksi terbalik | aksi 7 | kepala `01070000`: aksi 458752 |
| Nomor aksi 1 byte | aksi 7 | 66 byte, kepala terbaca `01070000`: aksi 458752 |
| `ntl` 8 desimal | aksi 7 | `b2d05e00`: 3.000 USD |
| Lupa 10000 | aksi 11 | `6b`: perp 107, bukan spot HYPE |
| Skala harga precompile | aksi 1 | `26a66`: harga 0,0015831 |
| TIF mulai dari 0 | aksi 1 | `2`: GTC, jadi sisa pesanan menetap di buku |

Akhiri dengan satu kalimat: semua varian ini tetap memberi transaksi yang berhasil.

**Penyederhanaan:** hanya empat dari 16 aksi. Alamat memakai akun contoh. Tidak ada yang dikirim.

### `PerjalananAksi` (bagian 5)

**Pertanyaan:** di titik mana hasil aksi diketahui, dan apa yang dilihat kontrak sebelum itu?

**Tampilan:** garis waktu mendatar dengan tombol maju dan mundur, serta pilihan "berhasil" atau "gagal". Tiga lajur: transaksi EVM, HyperCore, dan yang dibaca kontrak. Skala waktu tidak lurus, dan itu ditulis di layar.

Contoh: kontrak memindahkan 43,271995 USD dari perp ke spot. Saldo jalur berhasil adalah angka buatan (perp 50). Jalur gagal memakai saldo buatan 40, dengan galat dan waktu dari kejadian nyata.

| Langkah | Waktu | Transaksi EVM | HyperCore | Berhasil: kontrak membaca perp | Gagal: kontrak membaca perp |
|---|---|---|---|---|---|
| 0 | sebelum blok | belum ada | keadaan dibekukan untuk blok ini | 50 | 40 |
| 1 | 0 ms | `sendRawAction`, event terbit, status 1 | belum tahu | 50 | 40 |
| 2 | sesudah blok EVM | selesai | transfer EVM ke Core diproses | tidak ada transaksi | tidak ada transaksi |
| 3 | +34 ms | selesai | aksi masuk antrean | tidak ada transaksi | tidak ada transaksi |
| 4 | +370 ms berhasil, +483 ms gagal | selesai | dijalankan, atau `Insufficient balance for withdrawal.` | tidak ada transaksi | tidak ada transaksi |
| 5 | blok EVM berikutnya, sekitar +1 detik | `settle` | selesai | 6,728005 | 40 |

Hitungan: `50 - 43,271995 = 6,728005`.

**Tertutup sampai pelajar menebak:** sebelum langkah 1 di jalur gagal, tanya status transaksi EVM-nya: **berhasil** / revert / tertunda. Sebelum langkah 5, tanya: "Saldo perp masih 40. Apa artinya?" **Belum tentu gagal, bisa jadi masih antre** / pasti gagal / pasti berhasil. Jawaban salah diberi alasan yang sama dengan kuis 1 dan 7.

**Penyederhanaan:** +34 dan +370 ms berasal dari satu aksi lain, dan waktu antrean untuk aksi yang gagal tidak dicatat. Docs hanya menjanjikan "up to a few seconds", jadi langkah 5 bisa jatuh sebelum langkah 4. Saldonya buatan.

**Untuk kedua visual:** bisa dipakai dengan keyboard, perubahan diumumkan lewat `aria-live`, dan warna tidak menjadi satu-satunya tanda.

## Wawancara

| Pertanyaan | Poin jawaban |
|---|---|
| Bagaimana kontrak mengirim pesanan ke HyperCore? | `sendRawAction` di `0x3333`. Payload: versi, nomor aksi 3 byte, field ABI. Harga dan ukuran x 10^8. CoreWriter hanya menerbitkan event, dan HyperCore menjalankannya kemudian |
| Transaksinya berhasil, tetapi pesanannya tidak ada. Apa yang kamu periksa? | Status EVM tidak berarti apa-apa untuk Core. Decode event: versi, nomor aksi, asset ID, skala. Lalu akun Core, saldo, tick dan lot, minimum 10 dolar, jarak dari oracle. Cari aksinya di explorer L1, yang memuat galatnya |
| Mengapa aksi CoreWriter ditunda? | Supaya HyperEVM tidak menjadi jalan lebih cepat daripada mempool L1. Akibatnya kontrak tidak bisa memakai hasilnya di transaksi yang sama |
| Bagaimana kontrak tahu aksinya gagal? | Tidak ada callback. Simpan saldo sebelum mengirim, periksa lewat precompile di blok berikutnya, bukti dulu baru tenggat. Pilih saldo yang tidak bisa diubah orang lain. Bridge tidak dianggap gagal karena waktu |
| Vault memindahkan 10 HYPE ke Core, dan `totalAssets` turun 10 selama satu blok. Apa akibatnya, dan bagaimana memperbaikinya? | Harga share turun sesaat: yang deposit saat itu mendapat share terlalu banyak. Hitung yang di jalan sampai terlihat di Core, dan jangan sesudahnya. Atau tutup deposit dan penarikan selama ada kiriman |
| Review: kontrak punya `execute(bytes)` yang meneruskan ke CoreWriter, dan bisa dipanggil keeper. Komentarmu? | Keeper menguasai seluruh akun Core, termasuk mengirim uang keluar (6, 13) dan mendaftarkan API wallet (9). Ganti dengan fungsi per aksi dengan batas masing-masing |
| Apa yang harus ada sebelum kontrak mengirim uang pertamanya ke Core? | Akun Core aktif, jalan pulang (aksi 13 atau 6), pembatalan pesanan, `receive()` yang murah, HYPE untuk biaya, dan tes untuk aksi yang gagal |

## Mesin

Mesin web tidak perlu diubah. CoreWriter asli terpasang di `0x3333…3333` dan hanya menerbitkan event. `0x2222…2222` tidak punya kode di mesin, tetapi menerima HYPE, jadi Core tiruan membaca kenaikan saldonya. Event `Received` tidak terbit di web.

Batasnya: tidak ada `vm.roll`, jadi yang maju hanya waktu. Di forge lokal tanpa fork, CoreWriter tidak ada. Pasang dengan `vm.etch`.

## Keputusan lead dan yang belum pasti

Diputuskan lead (2026-12-27):

- Brief dan kedua lab diterima. Lab 2 tetap menghitung uang di jalan. Jangan menambah share, deposit orang lain, oracle, atau order.
- Penjelajah di bagian 1 memakai `berisiJawaban`.
- Tiga baris USDC dari docs Circle ditulis di pelajaran sebagai "menurut docs Circle".

### Sudah dijalankan (2026-12-27)

- Lab 1 di mesin web: solusi dan 2 varian benar lulus, 31 varian salah tertangkap. Gas paling besar 160.193.
- Lab 2 di mesin web: solusi dan 2 varian benar lulus, 30 varian salah tertangkap. Gas paling besar 504.221.
- Kedua lab lewat vitest di repo: 71 tes lulus.
- Ketiga panggilan Penjelajah, lewat mesin yang sama dari Node.
- Proyek fork: 5 dari 5 lulus di fork mainnet blok 54960400.

### Belum dijalankan

- Pembaca layar, dan browser selain Edge.

### Belum pasti

- Lampiran `CoreWriter.sol` di docs tidak bisa dibuka. Perilakunya dibaca dari bytecode mainnet.
- Halaman docs Circle tidak bisa dibuka langsung, jadi tiga baris USDC hanya dari cuplikan pencarian. Di pelajaran tulis "menurut docs Circle", dan jangan menyebut kapan biaya 1 USDC dipotong sebagai kepastian.
- Aksi 2, 3, 4, 5, 8, dan 10 hanya cocok antara docs dan pustaka, dan aksi 17 hanya dari docs. Lab 2 memakai aksi 4 dan 5.
- Belum terlihat pesanan CoreWriter yang gagal di mainnet. Sebab penolakannya diambil dari docs API.
- Batas paling lama penundaan tidak ditulis di docs. Karena itu aksi yang sudah dicatat gagal bisa saja masih berjalan sesudahnya.
- Gas transaksi sistem HYPE dari satu contoh.
